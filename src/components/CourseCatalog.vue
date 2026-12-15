<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '../api';
import type { LearningModule } from '../data/learning';
import AppDialog from './AppDialog.vue';

const emit = defineEmits<{ close: [] }>();
const courses = ref<LearningModule[]>([]);
const loading = ref(true);
const failed = ref(false);

async function loadCourses() {
  loading.value = true;
  failed.value = false;
  try {
    courses.value = await api<LearningModule[]>('/learning/modules');
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(loadCourses);
</script>

<template>
  <AppDialog v-slot="{ close }" title="课程目录" @close="emit('close')">
    <p v-if="loading" role="status">正在加载课程…</p>
    <p v-else-if="failed" role="alert">
      课程加载失败。<button type="button" class="app-button app-button--secondary app-button--compact" @click="loadCourses">重新加载</button>
    </p>
    <p v-else-if="!courses.length" role="status">暂无课程</p>
    <ul v-else>
      <li v-for="course in courses" :key="course.code">
        <RouterLink v-if="course.entrySlug" :to="'/knowledge/' + encodeURIComponent(course.entrySlug)" @click.exact="close()">
          {{ course.title }}<span aria-hidden="true">→</span>
        </RouterLink>
        <span v-else class="unavailable">{{ course.title }}<small>准备中</small></span>
      </li>
    </ul>
  </AppDialog>
</template>

<style scoped>
ul { list-style: none; margin: 0; padding: 0; }
a, .unavailable {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 44px;
  padding: 8px;
  margin: 0 -8px;
  font-size: 16px;
  border-radius: 8px;
}
a:hover { background: var(--app-surface); }
a span, .unavailable, p { color: var(--app-muted); }
</style>
