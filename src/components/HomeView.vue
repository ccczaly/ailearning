<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { api } from '../api';
import { useLearningPlan } from '../use-learning-plan';
import { planDay } from '../plan-day';
import { fullExperimentPath } from '../home-experiments';
import HomeExperiment from './home/HomeExperiment.vue';
import PlanLoadState from './PlanLoadState.vue';

const emit = defineEmits<{ openPlan: [] }>();
const { saved: plan, today, loadPlan, loadError } = useLearningPlan();
const dateLabel = computed(() => {
  const day = new Date(today.value + 'T12:00:00');
  return `${day.getMonth() + 1} 月 ${day.getDate()} 日　${day.toLocaleDateString('zh-CN', { weekday: 'long' })}`;
});
const day = computed(() => planDay(plan.value?.tasks ?? [], today.value));
const task = computed(() => day.value.next);
const emptyTitle = computed(() => {
  if (!plan.value) return '还没有学习计划';
  return day.value.status === 'completed' ? '今天的任务已完成' : '今天没有安排课程';
});

// 计划只包含课节 ID，章、节序号以当前发布的课程目录为准。
type Section = { id: number; parentId: number | null; nodeType: 'DIRECTORY' | 'LESSON'; title: string; contentMarkdown?: string };
const position = ref('');
const published = shallowRef<Section>();
const taskTitle = computed(() => published.value?.title || task.value?.title || '');
watch(() => task.value?.id, async (id, _, onCleanup) => {
  position.value = '';
  published.value = undefined;
  const current = task.value;
  if (!current) return;
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  try {
    const { sections } = await api<{ sections: Section[] }>(
      `/knowledge/${encodeURIComponent(current.slug)}`, { signal: controller.signal },
    );
    const lesson = sections.find(section => section.id === id && section.nodeType === 'LESSON');
    if (!lesson || controller.signal.aborted) return;
    published.value = lesson;
    const chapter = sections.filter(s => s.nodeType === 'DIRECTORY').findIndex(s => s.id === lesson.parentId);
    const index = sections.filter(s => s.nodeType === 'LESSON' && s.parentId === lesson.parentId).findIndex(s => s.id === id);
    if (chapter >= 0) position.value = `第 ${chapter + 1} 章 第 ${index + 1} 节`;
  } catch {
    // 目录信息不可用时仍可通过计划中的课节链接进入学习。
  }
});

</script>
<template>
  <main class="dayview">
    <div class="home-layout">
      <section class="today" aria-label="今日任务" aria-live="polite">
        <div class="day-label">
          <b>今日任务</b><span aria-hidden="true">·</span>
          <time :datetime="today">{{ dateLabel }}</time>
        </div>
        <PlanLoadState v-if="loadError || plan === undefined" :failed="loadError" @retry="loadPlan" />
        <template v-else-if="task">
          <h1 :class="{ long: taskTitle.length > 22 }" :aria-label="taskTitle">
            <span v-for="(line, i) in taskTitle.split('：')" :key="i">{{ line }}</span>
          </h1>
          <div class="details">
            <span>{{ task.module }}</span>
            <span v-if="position">{{ position }}</span>
            <span v-if="task.parts > 1">第 {{ task.part }}/{{ task.parts }} 段</span>
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9.5" /><path d="M12 6.5v6l4 2" />
              </svg>
              约 {{ task.duration }} 分钟
            </span>
          </div>
          <RouterLink class="app-button start" :to="{ path: '/knowledge/' + encodeURIComponent(task.slug), query: { section: task.id } }">
            开始学习
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17M13 5l7 7-7 7" /></svg>
          </RouterLink>
        </template>
        <template v-else>
          <h1>{{ emptyTitle }}</h1>
          <RouterLink v-if="plan" class="app-button start" to="/learning-plan">查看学习计划</RouterLink>
          <button v-else class="app-button start" @click="emit('openPlan')">创建学习计划</button>
        </template>
      </section>
      <HomeExperiment v-if="plan !== undefined && !loadError" :key="task?.id" :course="task?.slug"
        :title="taskTitle" :full-path="fullExperimentPath(published?.contentMarkdown)" />
    </div>
  </main>
</template>
<style scoped>
.dayview {
  background: #fff;
  align-items: center;
  justify-content: safe center;
  padding: 36px clamp(28px, 6vw, 80px) 64px;
  overflow: auto;
}
.home-layout {
  flex: none;
  width: min(1100px, 100%);
  display: grid;
  grid-template-columns: minmax(0, 45fr) minmax(0, 55fr);
  gap: clamp(48px, 7vw, 112px);
  align-items: center;
}
.today { display: flex; flex-direction: column; align-items: flex-start; container-type: inline-size; }
.home-layout:not(:has(.home-lab)) { grid-template-columns: minmax(0, 1fr); max-width: 760px; }
.home-layout:not(:has(.home-lab)) .today { align-items: center; text-align: center; }
.day-label, .details, .details span, .start {
  display: flex;
  align-items: center;
  gap: 14px;
}
.day-label { color: #69799f; font-size: 17px; letter-spacing: .3px; }
.day-label b { color: #607bdd; letter-spacing: 1px; }
h1 {
  max-width: 100%;
  margin: 24px 0 20px;
  font-size: clamp(30px, 10cqw, 52px);
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: -1px;
  color: #1c2949;
  overflow-wrap: anywhere;
  text-wrap: balance;
}
h1 span { display: block; }
h1.long { font-size: clamp(28px, 8cqw, 40px); }
.details { flex-wrap: wrap; gap: 6px 28px; color: #637298; font-size: 17px; overflow: hidden; }
.details span { gap: 6px; position: relative; }
.details > span + span::before { content: '·'; position: absolute; left: -17px; color: #a2acca; }
.today svg {
  width: 18px;
  height: 18px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.start {
  justify-content: center;
  margin-top: 42px;
  padding: 0 32px;
  min-width: 202px;
  min-height: 58px;
  gap: 18px;
  border-radius: 18px;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 1px;
}
.start svg { width: 22px; height: 22px; stroke-width: 1.9; }
@media (max-width: 1050px) {
  .dayview { padding-inline: 4vw; }
  .home-layout { gap: 40px; }
  .details { font-size: 15px; gap: 6px 22px; }
  .details > span + span::before { left: -14px; }
}
@media (max-width: 800px) {
  .dayview { justify-content: flex-start; padding: 32px 6vw; }
  .home-layout { max-width: 540px; grid-template-columns: 100%; gap: 40px; }
  .day-label { font-size: 15px; gap: 10px; }
  h1 { margin: 16px 0 12px; font-size: clamp(28px, 10cqw, 38px); }
  .start { margin-top: 25px; min-width: 164px; min-height: 50px; font-size: 18px; border-radius: 15px; }
}
</style>
