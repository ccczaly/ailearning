<script setup lang="ts">
import { computed, ref } from 'vue';
import MultimodalStation from './MultimodalStation.vue';
import MultimodalFilm from './MultimodalFilm.vue';

defineProps<{ lesson: number }>();
const questions = [
  '同一张站台照，想让 AI 读什么？', '只发时刻牌，能省下多少数据？',
  '只给 AI 一行数字，能认出发车时间吗？', '车站广播采得更密，会变长吗？',
  '车门开过吗？AI 看到了哪几帧？', '听到「开门」时，画面里的门开了吗？',
  '看到发车时间，就能说列车准点吗？', '怎样截出开门片段，让 AI 复核？',
];
const vision = ref(true);
const field = ref<'time' | 'platform'>('time');
const left = ref(0);
const top = ref(66);
const departed = ref(false);

// 只计算像素区的大小，不包含图片文件头。Base64 每 3 字节对应 4 个字符。
const base64 = computed(() => (500 - left.value) * 190 * 4);
const rate = ref(8);
const stereo = ref(false);
// 示意信号截取 2 毫秒。每毫秒采样数就是采样率的 kHz 数值。
function signal(ms: number) {
  return 74 - 44 * Math.sin(2 * Math.PI * ms) - 15 * Math.sin(5 * Math.PI * ms);
}
const curve = Array.from({ length:201 }, (_,i) => i * 2.4 + ',' + signal(i / 100)).join(' ');
const samples = computed(() => Array.from({ length:rate.value * 2 }, (_,i) => ({
  x:240 * i / rate.value, y:signal(i / rate.value),
})));
</script>
<template>
  <h2>{{ questions[lesson - 1] }}</h2>
  <MultimodalFilm v-if="lesson === 5 || lesson === 6 || lesson === 8" :lesson="lesson" />
  <div v-else class="lab-scene">
    <template v-if="lesson === 1">
      <MultimodalStation :highlight="vision ? field : undefined"/>
      <div class="lab-options">
        <button :aria-pressed="field === 'time'" @click="field = 'time'">几点开车</button>
        <button :aria-pressed="field === 'platform'" @click="field = 'platform'">几号站台</button>
        <button :aria-pressed="!vision" @click="vision = !vision">{{ vision ? '换纯文本模型' : '换视觉模型' }}</button>
      </div>
      <p class="lab-result" role="status">AI 回复 · <strong>{{ !vision ? '我无法读取图片。' : field === 'time' ? '计划 08:42 发车。' : '请到 3 号站台。' }}</strong></p>
    </template>

    <template v-else-if="lesson === 2">
      <MultimodalStation :left="left" />
      <label>裁去左侧 {{ left }} 像素 · {{ left >= 121 ? '已排除姓名牌' : '仍包含姓名牌' }}
        <input v-model.number="left" type="range" min="0" max="170" step="5">
      </label>
      <div role="status">
        <p class="lab-result">Base64 长度 <strong>{{ base64.toLocaleString('zh-CN') }} 字符</strong> · 少传 {{ left / 5 }}%</p>
        <p class="lab-note">按每像素 3 字节的原始 RGB 数据计算。</p>
      </div>
    </template>

    <template v-else-if="lesson === 3">
      <MultimodalStation :top="top" />
      <label>调整取景框上边缘，只读黄框里的内容
        <input v-model.number="top" type="range" min="15" max="110" step="1" dir="rtl">
      </label>
      <p class="lab-result" role="status">AI 观察 · <strong>{{ top > 78 ? '数字被裁掉，时间需核对。' : top > 32 ? '能读到 08:42，缺少完整表头。' : '计划发车时间是 08:42。' }}</strong></p>
    </template>

    <template v-else-if="lesson === 4">
      <figure>
        <figcaption class="lab-note">单个声道的 2 毫秒波形 · 圆点是采样位置</figcaption>
        <svg viewBox="-6 0 492 148" role="img" :aria-label="'蓝色波形上显示了 ' + samples.length + ' 个采样点'">
          <path d="M0 74H480" stroke="#cbd5e5" stroke-dasharray="4 4"/>
          <polyline :points="curve" fill="none" stroke="#a2b4ed" stroke-width="3"/>
          <g v-for="({ x,y },i) in samples" :key="i">
            <path :d="'M' + x + ' 74V' + y" stroke="#65bdac" stroke-width="2"/>
            <circle :cx="x" :cy="y" r="4" fill="#4f65ce"/>
          </g>
        </svg>
      </figure>
      <div class="settings">
        <label>采样率 {{ rate }} kHz<input v-model.number="rate" type="range" min="4" max="32" step="4"></label>
        <button class="lab-action" @click="stereo = !stereo">{{ stereo ? '双声道' : '单声道' }} ⇄</button>
      </div>
      <p class="lab-result" role="status">时长仍是 <strong>2 秒</strong> · {{ rate * 2000 }} 帧 · 16 位音频占 {{ rate * 4 * (stereo ? 2 : 1) }} kB</p>
    </template>

    <template v-else>
      <MultimodalStation :departed="departed" />
      <div class="lab-options">
        <button :aria-pressed="departed" @click="departed = !departed">{{ departed ? '只看计划时刻' : '调出实际发车记录' }}</button>
      </div>
      <p class="lab-result" role="status">
        {{ departed ? '实发 08:45，比计划' : '只看到计划时间 08:42，是否准点' }}
        <strong>{{ departed ? '晚了 3 分钟。' : '还需核实。' }}</strong>
      </p>
    </template>
  </div>
</template>
<style scoped>
h2 { margin-bottom:20px; }
label { display:grid; gap:8px; font-size:clamp(14px,3.4cqw,17px); color:var(--lab-muted); }
.settings { display:grid; align-items:center; gap:20px; grid-template-columns:minmax(0,1fr) auto; }
figure svg { display:block; width:100%; margin-top:8px; }
</style>
