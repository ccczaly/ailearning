<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from "vue";
import { moduleVisuals } from "../data/modules";
import type { LearningModule } from '../data/learning';
import ModuleIcon from "./ModuleIcon.vue";
import mentorImage from "../assets/xiaobaozi.png";

const props = defineProps<{ modules: LearningModule[] }>();
const planets = computed(() => props.modules.map((module, index) => ({
  ...(moduleVisuals.find(visual => visual.code === module.code) ?? moduleVisuals[index % moduleVisuals.length]!),
  ...module,
})));
const emit = defineEmits<{
  select: [module: LearningModule];
  send: [message: string];
}>();
const shell = ref<HTMLElement>();
const stage = ref<HTMLElement>();
const message = ref("");
let observer: ResizeObserver | undefined;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function resetParallax() {
  stage.value?.style.setProperty("--pointer-x", "0");
  stage.value?.style.setProperty("--pointer-y", "0");
}
function movePointer(event: PointerEvent) {
  if (!stage.value || !shell.value || reducedMotion.matches || event.pointerType !== "mouse") return;
  const rect = shell.value.getBoundingClientRect();
  const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
  const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
  stage.value.style.setProperty("--pointer-x", String(x));
  stage.value.style.setProperty("--pointer-y", String(y));
}
function send() {
  if (!message.value.trim()) return;
  emit("send", message.value.trim());
  message.value = "";
}
onMounted(() => {
  if (!shell.value || !stage.value) return;
  const fit = () => {
    if (!shell.value || !stage.value) return;
    stage.value.style.setProperty("--scene-scale", String(Math.min(
      shell.value.clientWidth / 1480,
      shell.value.clientHeight / 680,
      1.14,
    )));
  };
  observer = new ResizeObserver(fit);
  observer.observe(shell.value);
  fit();
  reducedMotion.addEventListener("change", resetParallax);
  window.addEventListener("blur", resetParallax);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  reducedMotion.removeEventListener("change", resetParallax);
  window.removeEventListener("blur", resetParallax);
});
</script>
<template>
  <section
    ref="shell"
    class="universe-shell"
    aria-label="AI 学习模块"
    @pointermove="movePointer"
    @pointerleave="resetParallax"
    @pointercancel="resetParallax"
  >
    <div
      ref="stage"
      class="universe-stage"
    >
      <div class="scene-halo" aria-hidden="true" />
      <!-- 开发阶段暂时隐藏动漫形象，恢复时移除 v-if。 -->
      <div v-if="false" class="mentor">
        <div class="mentor-platform" aria-hidden="true" />
        <img
          class="mentor-image"
          :src="mentorImage"
          alt="AI 导师小包子"
          fetchpriority="high"
          draggable="false"
        />
      </div>
      <button
        v-for="(item, index) in planets"
        :key="item.code"
        :title="item.description ?? item.title"
        class="planet-button"
        :class="{ 'label-left': item.x > 720, 'is-near': item.depth === 'near', 'is-far': item.depth === 'far' }"
        :style="{
          left: `${item.x - item.radius}px`,
          top: `${item.y - item.radius}px`,
          '--radius': `${item.radius}px`,
          '--planet-color': item.color,
          '--planet-ink': item.ink,
          '--float-delay': `${index * -0.7}s`,
          '--float-duration': `${5 + index * 0.3}s`,
        }"
        @click="emit('select', item)"
      >
        <span class="planet-face"
          ><span class="planet-surface" /><ModuleIcon :name="item.icon"
        /></span>
        <span class="planet-info"><strong>{{ item.title }}</strong></span>
      </button>
      <form class="chat-box" @submit.prevent="send">
        <span class="chat-icon" aria-hidden="true">✧</span
        ><input
          v-model="message"
          aria-label="你的学习想法"
          placeholder="和我聊聊你的学习想法…"
          maxlength="500"
        /><button
          class="send"
          :disabled="!message.trim()"
          aria-label="发送学习想法"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
          >
            <path
              d="m3 10 18-7-7 18-3-8-8-3Zm8 3L21 3"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </form>
    </div>
  </section>
</template>

<style scoped>
.universe-shell {
  flex: 1;
  min-height: 0;
  position: relative;
  width: 100%;
  isolation: isolate;
}
.universe-stage {
  position: absolute;
  width: 1440px;
  height: 660px;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%) scale(var(--scene-scale, 1));
  transform-origin: center;
}
.scene-halo {
  position: absolute;
  left: 430px;
  top: 240px;
  width: 590px;
  height: 380px;
  background: radial-gradient(ellipse, #dfdfff70, transparent 68%);
  pointer-events: none;
}
.mentor {
  position: absolute;
  z-index: 2;
  left: 534px;
  top: 26px;
  width: 372px;
  height: 472px;
  pointer-events: none;
}
.mentor-image {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center bottom;
  filter: drop-shadow(0 15px 19px #9499c51a);
  user-select: none;
}
.mentor-platform {
  position: absolute;
  left: 60px;
  right: 60px;
  bottom: -8px;
  height: 26px;
  border-radius: 50%;
  background: #dcd8f53b;
  filter: blur(10px);
}
.planet-button {
  --parallax: 3px;
  --float-height: -4px;
  position: absolute;
  display: block;
  width: calc(var(--radius) * 2);
  height: calc(var(--radius) * 2);
  padding: 0;
  text-align: left;
  border-radius: 70px;
  z-index: 1;
  will-change: transform;
  animation: gentle-float var(--float-duration) ease-in-out var(--float-delay) infinite;
  translate: calc(var(--pointer-x, 0) * var(--parallax)) calc(var(--pointer-y, 0) * var(--parallax));
  transition: translate 0.65s cubic-bezier(0.22, 1, 0.36, 1);
}
.planet-face {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  transition: transform 0.3s ease;
  transform: scale(var(--orb-scale, 1));
  color: var(--planet-ink);
}
.planet-surface {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 25%,
    color-mix(in srgb, var(--planet-color) 18%, white) 0%,
    color-mix(in srgb, var(--planet-color) 48%, white) 48%,
    color-mix(in srgb, var(--planet-color) 78%, white) 100%);
  border: 1.5px solid color-mix(in srgb, var(--planet-color) 35%, white);
  box-shadow: inset 2px 3px 0 #ffffff80, 0 8px 18px color-mix(in srgb, var(--planet-color) 15%, transparent);
}
.planet-surface:before {
  content: "";
  position: absolute;
  top: 16%;
  left: 23%;
  width: 22%;
  height: 10%;
  border-radius: 50%;
  background: #ffffff80;
  transform: rotate(-35deg);
}
.planet-face svg {
  position: relative;
  width: 36%;
  height: 36%;
  max-width: 42px;
  max-height: 42px;
  filter: drop-shadow(0 1px 1px #fff8);
  opacity: 0.92;
}
.planet-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 112px;
  position: absolute;
  top: 50%;
  left: calc(100% + 18px);
  transform: translateY(-50%);
  opacity: var(--label-opacity, 1);
  white-space: nowrap;
  text-shadow: 0 1px 8px #f8faff;
}
.planet-info strong {
  font-size: 15px;
  font-weight: 550;
  letter-spacing: 0.4px;
  transition: color 0.2s;
}
.planet-button:hover strong {
  color: var(--planet-ink);
}
.chat-box {
  position: absolute;
  left: 460px;
  top: 588px;
  width: 520px;
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 10px 12px 10px 22px;
  background: #ffffffeb;
  border: 1px solid #dfe5ff;
  border-radius: 25px;
  box-shadow: 0 12px 38px #aab6ef26;
  z-index: 5000;
}
.chat-icon {
  font-size: 28px;
  color: #98a8d6;
}
.chat-box input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #344264;
  font-size: 14px;
  padding: 12px 0;
}
.chat-box input::placeholder {
  color: #9da8bf;
}
.chat-box:focus-within {
  outline: 2px solid #aebaf5;
}
.send {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 16px;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, #8198fb, #5e75e4);
  color: white;
  box-shadow: 0 4px 10px #8198fb30;
  transition:
    opacity 0.2s,
    transform 0.2s;
}
.send svg {
  width: 23px;
  height: 23px;
}
.send:hover:not(:disabled) {
  transform: translateY(-2px);
}
.send:disabled {
  opacity: 0.55;
  cursor: default;
}
.label-left .planet-info {
  left: auto;
  right: calc(100% + 18px);
  text-align: right;
  align-items: flex-end;
}
.planet-button:hover .planet-face,
.planet-button:focus-visible .planet-face {
  transform: translateY(-3px) scale(1.045);
}
@keyframes gentle-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(var(--float-height, -6px)); }
}
@media (prefers-reduced-motion: reduce) {
  .planet-button { animation: none; }
}

.planet-button.is-near {
  --parallax: 9px;
  --float-height: -6px;
  z-index: 3;
}
.is-far .planet-surface {
  background: radial-gradient(circle at 32% 25%,
    color-mix(in srgb, var(--planet-color) 12%, white),
    color-mix(in srgb, var(--planet-color) 36%, white) 48%,
    color-mix(in srgb, var(--planet-color) 58%, white));
  box-shadow: inset 2px 3px 0 #ffffff80, 0 4px 12px color-mix(in srgb, var(--planet-color) 10%, transparent);
}
@media (prefers-reduced-motion: reduce), (hover: none), (pointer: coarse) {
  .planet-button { translate: none; }
  .planet-button:hover .planet-face,
  .planet-button:focus-visible .planet-face { transform: none; }
}
</style>
