package com.ailearning.server;

import com.ailearning.server.LearningPlanController.Plan;
import com.ailearning.server.LearningPlanController.Task;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
public class LearningPlanReader {
    private static final ObjectMapper JSON = new ObjectMapper();
    private final JdbcTemplate jdbc;

    public LearningPlanReader(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public Plan read(long userId) {
        var plans=jdbc.query("SELECT preferences_json,started FROM learning_plans WHERE user_id=?",
            (rs,n) -> new Plan(1, JSON.readValue(rs.getString(1), AiPlanController.Preferences.class), rs.getString(2), List.of()), userId);
        if(plans.isEmpty()) return null;
        var tasks=jdbc.query("""
            SELECT t.*,s.title,s.estimated_minutes,p.status AS progress_status,k.module_title
            FROM learning_plan_tasks t JOIN knowledge_sections s ON s.id=t.section_id
            JOIN (SELECT p.slug,m.title AS module_title FROM knowledge_points p JOIN learning_modules m ON m.id=p.module_id) k ON k.slug=t.course_slug
            LEFT JOIN user_section_progress p ON p.user_id=t.user_id AND p.section_id=t.section_id
            WHERE t.user_id=? ORDER BY t.task_order
            """, (rs,n) -> new Task(rs.getLong("section_id"),rs.getString("course_slug"),rs.getString("title"),rs.getString("module_title"),
                rs.getInt("estimated_minutes")>0 ? rs.getInt("estimated_minutes") : 20,"COMPLETED".equals(rs.getString("progress_status")),
                rs.getString("study_date"),rs.getInt("end_minute")-rs.getInt("start_minute"),rs.getInt("part"),rs.getInt("parts"),rs.getInt("start_minute"),rs.getInt("end_minute"),rs.getString("block_id")),userId);
        var plan=plans.getFirst();
        return new Plan(1,plan.preferences(),plan.started(),tasks);
    }
}
