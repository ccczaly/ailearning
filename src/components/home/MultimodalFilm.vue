<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps<{ lesson: number }>();
const frames = [0, 1, 2, 3, 4, 5];
const gap = ref(2);
const voice = ref(1.5);
const start = ref(4);
const end = ref(2);
const overlap = computed(() => Math.max(0, Math.min(4, voice.value + 1) - Math.max(voice.value, 3)));

function selected(second: number) {
  if (props.lesson === 5) return second % gap.value === 0;
  if (props.lesson === 6) return second < voice.value + 1 && second + 1 > voice.value;
  return second >= start.value && second < end.value;
}
</script>
<template>
  <div class="lab-scene">
    <div class="timeline">
      <div class="film" role="img" aria-label="六秒的车门录像，每格一秒。仅第 3 至 4 秒可见车门打开。">
        <div v-for="sec in frames" :key="sec" :class="{ chosen:selected(sec) }">
          <svg viewBox="0 0 72 98" aria-hidden="true">
            <rect width="72" height="98" fill="#cbdaff"/>
            <rect x="7" y="11" width="58" height="81" rx="6" fill="#304668"/>
            <rect x="10" y="14" width="52" height="75" fill="#fff3cf"/>
            <path d="M9 47h54v23H9Z" fill="#73b990"/>
            <path d="M9 70h54v19H9Z" fill="#efbb77"/>
            <g v-for="side in [0,1]" :key="side" :transform="side ? 'translate(72 0) scale(-1 1)' : ''">
              <g :transform="sec === 3 ? 'translate(-17 0)' : ''">
                <rect x="9" y="13" width="26" height="78" rx="2" fill="#718ae0"/>
                <rect x="13" y="20" width="18" height="32" rx="3" fill="#e3f4ff"/>
                <path d="M15 40 29 25M15 49 29 34" stroke="white" stroke-width="3"/>
                <rect x="9" y="57" width="26" height="6" fill="#fff"/>
              </g>
            </g>
            <rect y="91" width="72" height="7" fill="#475b89"/>
            <rect x="25" y="3" width="22" height="5" rx="2" :fill="sec === 3 ? '#0d8369' : '#829ac3'"/>
          </svg>
          <span>{{ sec }}s</span>
        </div>
      </div>
      <div v-if="lesson === 6" class="caption-track">
        <b :style="{ left:voice / 6 * 100 + '%' }">开门</b>
      </div>
    </div>
    <template v-if="lesson === 5">
      <label>每 {{ gap }} 秒取一帧，共 {{ frames.filter(selected).length }} 帧
        <input v-model.number="gap" type="range" min="1" max="5">
      </label>
      <p role="status" class="lab-result">AI 只看亮起的帧。<strong>{{ selected(3) ? '截到了 3 秒处的开门画面。' : '没拍到开门，不能断定门没开过。' }}</strong></p>
    </template>
    <template v-else-if="lesson === 6">
      <label>移动语音「开门」 · {{ voice }} 至 {{ voice + 1 }} 秒
        <input v-model.number="voice" type="range" min="0" max="5" step="0.5">
      </label>
      <p role="status" class="lab-result">与开门画面（3 至 4 秒）<strong>重合 {{ overlap }} 秒</strong>。{{ overlap === 1 ? '音画已对齐。' : '' }}</p>
    </template>
    <template v-else>
      <div class="bounds">
        <label>起点 {{ start }} 秒<input v-model.number="start" type="range" min="0" max="5"></label>
        <label>终点 {{ end }} 秒<input v-model.number="end" type="range" min="1" max="6"></label>
      </div>
      <p role="status" class="lab-result">
        <strong>{{ start >= end ? '范围无效' : '选中 ' + (end - start) + ' 秒' }}</strong> ·
        {{ start >= end ? '起点必须早于终点。' : selected(3) ? '包含开门片段，可以交给模型复核。' : '漏掉了开门画面，请调整范围。' }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.film { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); }
.film > div { padding:4px; color:var(--lab-muted); text-align:center; font-size:15px; }
svg { display:block; width:100%; border-radius:6px; margin-bottom:9px; opacity:.43; }
.chosen svg { opacity:1; outline:2px solid var(--lab-accent); outline-offset:1px; }
.chosen span { color:var(--lab-accent); font-weight:600; }
.caption-track { margin-top:8px; position:relative; height:30px; border-radius:6px; background:#edf1fc; }
.caption-track b { position:absolute; width:16.6667%; line-height:30px; text-align:center; background:#7553b5; color:#fff; border-radius:6px; font-size:14px; }
label { display:grid; gap:8px; font-size:16px; color:var(--lab-muted); }
.bounds { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px; }
</style>
