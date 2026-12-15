package com.ailearning.server;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import static org.junit.jupiter.api.Assertions.*;

class PlanTaskToolsTests {
    JdbcTemplate database() {
        var jdbc = new JdbcTemplate(new DriverManagerDataSource("jdbc:h2:mem:" + UUID.randomUUID() + ";MODE=MySQL;DB_CLOSE_DELAY=-1", "sa", ""));
        jdbc.execute("CREATE TABLE ai_plan_drafts(user_id BIGINT,conversation_id BIGINT,draft_json LONGTEXT,status VARCHAR(32),PRIMARY KEY(user_id,conversation_id))");
        return jdbc;
    }
    @Test void partialTurnsPersistAndSecondTurnFillsOnlyMissingFields() {
        var jdbc = database();
        java.util.function.Supplier<AiPlanController.Preferences> unused = () -> fail("New plans must not read saved settings");
        var tools = new PlanTaskTools(jdbc,1,10,null,unused);
        var initial = tools.prepare().call("{}");
        assertTrue(initial.contains("needs_input"));
        assertTrue(initial.contains("goal"));
        assertNull(tools.proposal());
        // Reconstruct on each turn, exactly as the chat endpoint does.
        tools = new PlanTaskTools(jdbc,1,10,null,unused);
        assertTrue(tools.prepare().call("{\"goal\":\"agent\",\"schedule\":[{\"date\":\"2026-11-09\",\"weekday\":1,\"slots\":[{\"startTime\":\"20:17\",\"endTime\":\"22:17\"}]}]}").contains("ready"));
        assertTrue(tools.generate().call("{}").contains("preview_pending"));
        assertEquals("20:17", tools.proposal().schedule().getFirst().slots().getFirst().startTime());
        assertEquals("agent", tools.proposal().goal());
        assertFalse(tools.adjustsSavedPlan());
        assertEquals("beginner", tools.proposal().level());
        assertTrue(new PlanTaskTools(jdbc,2,10,null,unused).prepare().call("{}").contains("needs_input"));
        assertTrue(new PlanTaskTools(jdbc,1,11,null,unused).prepare().call("{}").contains("needs_input"));
        assertTrue(tools.prepare().call("{\"reset\":true}").contains("needs_input"));
        assertNull(tools.proposal());
    }
    @Test void datePatchPreservesOtherDatesAndInvalidInputDoesNotOverwriteDraft() {
        var jdbc = database();
        var tools = new PlanTaskTools(jdbc,1,10,null,() -> null);
        tools.prepare().call("{\"goal\":\"agent\",\"schedule\":[{\"date\":\"2026-11-09\",\"weekday\":1,\"slots\":[{\"startTime\":\"09:00\",\"endTime\":\"11:00\"}]}]}");
        tools.prepare().call("{\"schedule\":[{\"date\":\"2026-11-10\",\"weekday\":2,\"slots\":[{\"startTime\":\"14:00\",\"endTime\":\"16:00\"}]}]}");
        assertTrue(tools.prepare().call("{\"goal\":\"invalid\"}").contains("invalid_input"));
        var draft = tools.prepare().call("{}");
        assertTrue(draft.contains("2026-11-09"));
        assertTrue(draft.contains("2026-11-10"));
        assertTrue(draft.contains("agent"));
    }

    @Test void adjustmentReadsSavedSettingsOrTheSelectedPreviewAcrossConversations() {
        var jdbc = database();
        var saved = new AiPlanController.Preferences("rag", "familiar", 0, java.util.List.of(), null,
            java.util.List.of(new AiPlanController.StudyDay("2026-11-09", 1,
                java.util.List.of(new AiPlanController.Slot("20:17", "21:00")))));
        var lessonChat = new PlanTaskTools(jdbc, 1, 10, null, () -> saved);
        lessonChat.prepare().call("""
            {"useCurrent":true,"goal":"agent"}
            """);
        lessonChat.generate().call("{}");
        assertEquals(saved.schedule(), lessonChat.proposal().schedule());
        assertTrue(lessonChat.adjustsSavedPlan());
        assertEquals("familiar", lessonChat.proposal().level());

        var planChat = new PlanTaskTools(jdbc, 1, 11, 10L, () -> fail("Preview has priority"));
        planChat.prepare().call("""
            {"useCurrent":true,"schedule":[{"date":"2026-11-10","weekday":2,"slots":[]}]}
            """);
        planChat.generate().call("{}");
        assertEquals("agent", planChat.proposal().goal());
        assertTrue(planChat.adjustsSavedPlan());
        assertEquals(2, planChat.proposal().schedule().size());
        assertEquals(saved.schedule().getFirst(), planChat.proposal().schedule().getFirst());
        planChat.prepare().call("{\"reset\":true}");
        planChat.generate().call("{}");
        assertFalse(planChat.adjustsSavedPlan());
        var other = new PlanTaskTools(jdbc, 2, 11, 10L, () -> saved);
        assertTrue(other.prepare().call("{\"useCurrent\":true}").contains("no_preview"));
        assertTrue(other.generate().call("{}").contains("no_preview"));
        assertNull(other.proposal());
        var empty = new PlanTaskTools(jdbc, 2, 12, null, () -> null);
        assertTrue(empty.prepare().call("{\"useCurrent\":true}").contains("no_plan"));
        assertTrue(empty.generate().call("{}").contains("no_plan"));
        assertNull(empty.proposal());
    }
}
