<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue';

const props = defineProps<{ title: string; closeLabel?: string; busy?: boolean; wide?: boolean }>();
const emit = defineEmits<{ close: [] }>();
const dialog = ref<HTMLDialogElement>();
const titleId = useId();

function close() {
  if (!props.busy) dialog.value?.close();
}

onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => dialog.value?.close());
</script>

<template>
  <dialog ref="dialog" :aria-labelledby="titleId" :class="{ wide }"
    @click.self="close" @cancel.prevent="close" @close="emit('close')">
    <div class="panel">
      <header>
        <h2 :id="titleId">{{ title }}</h2>
        <button type="button" autofocus :aria-label="closeLabel ?? '关闭' + title" :disabled="busy" @click="close">×</button>
      </header>
      <slot :close="close" />
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(440px, 100% - 32px);
  max-height: calc(100dvh - 32px);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 0;
  border: 0;
  border-radius: 16px;
  color: var(--app-text);
  background: white;
}
dialog.wide { width: min(540px, 100% - 32px); }
dialog::backdrop { background: rgb(21 35 68 / 32%); }
.panel { padding: 0 clamp(16px, 5vw, 24px) 20px; }
header {
  position: sticky;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 0 12px;
  background: white;
}
h2 { margin: 0; font-size: 20px; }
button {
  flex: none;
  width: 36px;
  height: 36px;
  margin-right: -8px;
  border-radius: 8px;
  color: var(--app-muted);
  font-size: 24px;
  line-height: 1;
}
button:hover:enabled { background: var(--app-surface); }
button:disabled { opacity: .55; cursor: wait; }
</style>
