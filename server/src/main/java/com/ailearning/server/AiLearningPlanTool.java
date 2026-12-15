package com.ailearning.server;

import com.ailearning.server.LearningPlanController.Plan;
import com.ailearning.server.LearningPlanController.Task;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.definition.ToolDefinition;
import org.springframework.ai.tool.execution.ToolExecutionException;
import org.springframework.http.HttpStatus;
import tools.jackson.databind.ObjectMapper;

/** Bound to one authenticated chat turn. Never exposes the account ID or a write operation. */
final class AiLearningPlanTool implements ToolCallback {
    static final String NAME = "get_current_learning_plan";
    private static final int MAX_TASKS = 50;
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final ToolDefinition DEFINITION = ToolDefinition.builder().name(NAME)
        .description("只读查询当前账号已保存的学习计划、计划内完成情况和指定日期的实际课节安排。{} 返回全计划概览和从今天起七天的任务。查某一天时传 startDate 和 days=1。")
        .inputSchema("""
            {"type":"object","properties":{
              "startDate":{"type":"string","description":"查询起始日期 YYYY-MM-DD，默认上海今天"},
              "days":{"type":"integer","minimum":1,"maximum":31,"description":"查询天数，默认 7"}
            },"additionalProperties":false}
            """).build();

    private final long userId;
    private final LearningPlanReader reader;
    private Optional<Plan> snapshot;

    AiLearningPlanTool(long userId, LearningPlanReader reader) {
        this.userId = userId;
        this.reader = reader;
    }

    @Override public ToolDefinition getToolDefinition() { return DEFINITION; }

    // A follow-up adjustment in this turn must use the same saved settings as the query.
    private synchronized Optional<Plan> saved() {
        if (snapshot == null) {
            try {
                snapshot = Optional.ofNullable(reader.read(userId));
            } catch (RuntimeException failure) {
                throw new ToolExecutionException(DEFINITION, new AiException(HttpStatus.SERVICE_UNAVAILABLE, "AI_PLAN_UNAVAILABLE"));
            }
        }
        return snapshot;
    }

    AiPlanController.Preferences preferences() {
        return saved().map(Plan::preferences).orElse(null);
    }

    @Override public String call(String arguments) {
        var today = LocalDate.now(ZoneId.of("Asia/Shanghai"));
        LocalDate start, end;
        try {
            var input = JSON.readTree(arguments == null || arguments.isBlank() ? "{}" : arguments);
            if (!input.isObject() && !input.isNull()) throw new IllegalArgumentException();
            start = input.hasNonNull("startDate") ? LocalDate.parse(input.get("startDate").asString()) : today;
            int days = 7;
            if (input.hasNonNull("days")) {
                var count = input.get("days");
                if (!count.isIntegralNumber() || !count.canConvertToInt()) throw new IllegalArgumentException();
                days = count.intValue();
                if (days < 1 || days > 31) throw new IllegalArgumentException();
            }
            end = start.plusDays(days - 1);
        } catch (RuntimeException invalid) {
            throw new ToolExecutionException(DEFINITION, new AiException(HttpStatus.BAD_REQUEST, "AI_TOOL_ARGUMENTS_INVALID"));
        }
        var plan = saved();
        if (plan.isEmpty()) return JSON.writeValueAsString(Map.of("status", "no_plan"));
        return JSON.writeValueAsString(summarize(plan.get(), today.toString(), start.toString(), end.toString()));
    }

    private record LessonTask(String date, String startTime, String endTime, int minutes, String module,
                              String title, int part, int parts, boolean completed) {
        static LessonTask of(Task task) {
            return new LessonTask(task.date(), time(task.startMinute()), time(task.endMinute()), task.duration(),
                task.module(), task.title(), task.part(), task.parts(), task.completed());
        }
        private static String time(int minute) {
            return String.format(Locale.ROOT, "%02d:%02d", minute / 60, minute % 60);
        }
    }

    private record Summary(String status, String goal, String level, String started, String lastTaskDate,
                           List<String> modules, long totalLessons, long completedLessons, int plannedMinutes,
                           LessonTask nextPendingTask, String startDate, String endDate, int tasksInRange,
                           boolean truncated, List<LessonTask> tasks) {}

    private static Summary summarize(Plan plan, String today, String start, String end) {
        var ordered = plan.tasks().stream().sorted(Comparator.comparing(Task::date).thenComparingInt(Task::startMinute)).toList();
        var inRange = ordered.stream().filter(t -> t.date().compareTo(start) >= 0 && t.date().compareTo(end) <= 0).toList();
        var next = ordered.stream().filter(t -> !t.completed() && t.date().compareTo(today) >= 0)
            .findFirst().map(LessonTask::of).orElse(null);
        // Multiple time blocks can share one lesson and one completion record.
        return new Summary("saved", plan.preferences().goal(), plan.preferences().level(), plan.started(),
            ordered.isEmpty() ? null : ordered.getLast().date(), ordered.stream().map(Task::module).distinct().toList(),
            ordered.stream().map(Task::id).distinct().count(),
            ordered.stream().filter(Task::completed).map(Task::id).distinct().count(),
            ordered.stream().mapToInt(Task::duration).sum(), next, start, end, inRange.size(), inRange.size() > MAX_TASKS,
            inRange.stream().limit(MAX_TASKS).map(LessonTask::of).toList());
    }
}
