package com.ailearning.server;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.ai.tool.execution.ToolExecutionException;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AiLearningPlanToolTests {
    private final LearningPlanReader reader = mock(LearningPlanReader.class);
    private final AiLearningPlanTool tool = new AiLearningPlanTool(7, reader);
    private final ObjectMapper json = new ObjectMapper();

    @Test void filtersActualTasksByDateAndCountsSplitLessonsOnlyOnce() {
        var settings = new AiPlanController.Preferences("agent", "familiar", 30, List.of(1));
        var first = new LearningPlanController.Task(10, "agents", "课节一", "AI Agent", 30, true,
            "2026-11-09", 15, 1, 2, 1425, 1440, null);
        var second = new LearningPlanController.Task(10, "agents", "课节一", "AI Agent", 30, true,
            "2026-11-10", 15, 2, 2, 540, 555, null);
        var third = new LearningPlanController.Task(11, "agents", "课节二", "AI Agent", 20, false,
            "2026-11-10", 20, 1, 1, 555, 575, null);
        when(reader.read(7)).thenReturn(new LearningPlanController.Plan(1, settings, "2026-11-09", List.of(third, second, first)));
        var day = json.readTree(tool.call("""
            {"startDate":"2026-11-10","days":1,"userId":999,"completed":true}
            """));
        assertEquals(2, day.get("totalLessons").intValue());
        assertEquals(1, day.get("completedLessons").intValue());
        assertEquals(50, day.get("plannedMinutes").intValue());
        assertEquals(2, day.get("tasks").size());
        assertEquals(2, day.get("tasks").get(0).get("part").intValue());
        assertFalse(day.get("tasks").get(1).get("completed").booleanValue());
        var range = json.readTree(tool.call("{\"startDate\":\"2026-11-09\",\"days\":2}"));
        assertEquals("24:00", range.get("tasks").get(0).get("endTime").asString());
        var empty = json.readTree(tool.call("{\"startDate\":\"2026-11-11\"}"));
        assertEquals("saved", empty.get("status").asString());
        assertEquals(0, empty.get("tasksInRange").intValue());
        assertEquals(settings, tool.preferences());
        verify(reader).read(7);
        verifyNoMoreInteractions(reader);
    }

    @Test void badDatesAndQueryFailuresNeverBecomeAnEmptyPlan() {
        for (var input : List.of("bad", "[]", "{\"startDate\":\"2026-02-30\"}", "{\"days\":0}", "{\"days\":32}", "{\"days\":1.5}")) {
            var failure = assertThrows(ToolExecutionException.class, () -> tool.call(input));
            assertEquals("AI_TOOL_ARGUMENTS_INVALID", AiService.errorCode(failure));
        }
        verifyNoInteractions(reader);
        when(reader.read(7)).thenThrow(new IllegalStateException("private SQL details"));
        var failure = assertThrows(ToolExecutionException.class, () -> tool.call("{}"));
        assertEquals("AI_PLAN_UNAVAILABLE", AiService.errorCode(failure));
        assertFalse(failure.toString().contains("private SQL details"));
    }
}
