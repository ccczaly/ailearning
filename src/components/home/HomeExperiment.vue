<script setup lang="ts">
import { computed, ref, shallowRef, watch, type Component } from 'vue';
import { matchSubject, moduleNames, subjects, type LabCourse } from '../../home-experiments';

const props = defineProps<{ course?: string; title?: string; fullPath?: string }>();
const modules = {
  'engineering-basics': () => import('./EngineeringLab.vue'),
  'llm-basics': () => import('./FoundationLab.vue'),
  'llm-app-dev': () => import('./ApplicationLab.vue'),
  agents: () => import('./AgentLab.vue'),
  rag: () => import('./RetrievalLab.vue'),
  mcp: () => import('./McpLab.vue'),
  multimodal: () => import('./MultimodalLab.vue'),
  'app-engineering': () => import('./QualityLab.vue'),
  deployment: () => import('./DeploymentLab.vue'),
};
const freeCourse = ref<LabCourse>('llm-basics');
const freeLesson = ref(5);
const scene = computed(() => {
  const subject = props.course ? matchSubject(props.course, props.title ?? '')
    : { course: freeCourse.value, lesson: freeLesson.value };
  if (!subject) return;
  const { course, lesson } = subject;
  if (course === 'llm-basics' && lesson === 5) return { load: () => import('./NextWordExperiment.vue'), lesson };
  if (course === 'rag' && lesson === 2) return { load: () => import('./ChunkingExperiment.vue'), lesson };
  if (course === 'llm-basics' && lesson === 27) return { load: modules.rag, lesson: 6 };
  if (course === 'agents') {
    if (lesson === 14 || lesson === 15) return { load: () => import('./ContextLab.vue'), lesson };
    if (lesson >= 18 && lesson <= 20) return { load: modules.rag, lesson: [1, 3, 9][lesson - 18]! };
  }
  if (course === 'llm-app-dev' && (lesson === 5 || lesson === 6)) return { load: () => import('./ContextLab.vue'), lesson };
  return { load: modules[course], lesson };
});
const active = shallowRef<Component>();
const failed = ref(false);
const reset = ref(0);
const retry = ref(0);
watch([scene, retry], async ([target], _, onCleanup) => {
  let stale = false;
  onCleanup(() => { stale = true; });
  active.value = undefined;
  failed.value = false;
  if (!target) return;
  try {
    const loaded = await target.load();
    if (!stale) active.value = loaded.default;
  } catch {
    if (!stale) failed.value = true;
  }
}, { immediate: true });
</script>

<template>
  <section v-if="scene" class="home-lab" :aria-label="course ? '本节小实验' : '自由实验'">
    <div v-if="!course" class="lab-picker">
      <select v-model="freeCourse" aria-label="实验模块" @change="freeLesson = 1">
        <option v-for="(name, slug) in moduleNames" :key="slug" :value="slug">{{ name }}</option>
      </select>
      <select v-model="freeLesson" aria-label="实验主题">
        <option v-for="(name, index) in subjects[freeCourse]" :key="index" :value="index + 1">{{ name }}</option>
      </select>
    </div>
    <div v-if="failed" role="alert">小实验加载失败，<button type="button" class="lab-action" @click="retry++">重试</button></div>
    <component v-else-if="active" :is="active" :key="reset" :lesson="scene.lesson" />
    <p v-else role="status">正在准备小实验…</p>
    <div class="lab-footer">
      <span>教学模拟</span>
      <a v-if="fullPath" :href="fullPath" target="_blank" rel="noopener">进入完整实验 ↗</a>
      <button v-if="active" type="button" @click="reset++">重新试试</button>
    </div>
  </section>
</template>

<style>
.home-lab {
  container-type: inline-size;
  color: #202d46;
  --lab-accent: #536acf;
  --lab-muted: #65748c;
  --lab-green: #23826d;
  --lab-warm: #a96025;
  --lab-soft: #eef2ff;
  font-size: 16px;
  overflow-wrap: anywhere;
}
.home-lab :where(h2, p, figure) { margin: 0; }
.home-lab :where(h2) { font-size: clamp(21px, 5cqw, 25px); font-weight: 600; line-height: 1.45; text-wrap: balance; }
.home-lab .lab-scene { display: flex; flex-direction: column; gap: clamp(16px, 4.5cqw, 22px); }
.home-lab .lab-prompt { font-size: clamp(17px, 4cqw, 20px); }
.home-lab .lab-options { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.home-lab :where(.lab-options button, .lab-action) {
  padding: 7px clamp(10px, 3cqw, 16px);
  min-height: 40px;
  border-radius: 11px;
  font-size: clamp(14px, 3.2cqw, 16px);
  background: #f5f7fb;
  color: #3c506b;
}
.home-lab :where(.lab-options button[aria-pressed=true], .lab-options button.active, .lab-action) {
  background: var(--lab-soft);
  color: #475fc5;
  font-weight: 600;
}
.home-lab :where(button:disabled) { opacity: .55; cursor: default; }
.home-lab :where(.lab-options button, .lab-action):hover:enabled { background: #e5ebff; }
.home-lab :where(input[type=range]) { width: 100%; margin: 0; accent-color: #6076df; cursor: pointer; }
.home-lab .lab-result { font-size: clamp(16px, 3.5cqw, 17px); line-height: 1.75; }
.home-lab .lab-result strong { color: var(--lab-accent); }
.home-lab .lab-note { font-size: 14px; color: var(--lab-muted); }
.home-lab .lab-footer, .home-lab .lab-picker { display: flex; align-items: center; gap: 16px; }
.home-lab .lab-footer { flex-wrap: wrap; gap: 4px 16px; margin-top: 22px; font-size: 14px; color: var(--lab-muted); }
.home-lab .lab-footer span { margin-right: auto; }
.home-lab .lab-footer :is(button, a) { color: var(--lab-accent); padding: 6px 0; }
.home-lab .lab-footer :is(button, a):hover { text-decoration: underline; }
.home-lab .lab-picker { margin-bottom: 20px; gap: 8px; }
.home-lab .lab-picker select { min-width: 0; max-width: 58%; color: var(--lab-accent); background: #f6f8ff; padding: 7px; border: 0; border-radius: 9px; font-size: 15px; text-overflow: ellipsis; }
@media (pointer: coarse) {
  .home-lab :where(button, input[type=range], select) { min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .home-lab *, .home-lab *::before, .home-lab *::after { animation: none !important; transition: none !important; }
}
</style>
