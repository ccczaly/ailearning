<script setup lang="ts">
defineProps<{ failed: boolean }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <div v-if="failed" class="plan-error" role="alert">
    <p>学习计划加载失败</p>
    <button type="button" class="app-button app-button--compact" @click="$emit('retry')">重新加载</button>
  </div>
  <p v-else role="status">正在加载学习计划…</p>
</template>

<style scoped>
.plan-error { color: var(--app-text); }
.plan-error p { font-size: 18px; font-weight: 600; }
</style>
