<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { documents, splitText } from '../../rag-interaction';

const text = documents[0].text;
const condition = '之后未通过，不清除已有通过状态';
const size = ref(16);
const overlap = ref(4);
const chunks = computed(() => splitText(text, size.value, overlap.value));
const selected = ref(1);
// 调整窗口时优先召回一条完整证据。手动选择时只以用户提供的片段作答。
watch(chunks, values => {
  const intact = values.findIndex(chunk => chunk.text.includes(condition));
  selected.value = intact >= 0 ? intact : values.findIndex(chunk => chunk.text.includes('之后未通过'));
  if (selected.value < 0) selected.value = 1;
});
const active = computed(() => chunks.value[selected.value]!);
const enough = computed(() => active.value.text.includes(condition));
const colors = ['#6079df', '#3da68e', '#a184d8', '#df944b'];
</script>

<template>
  <div class="chunking">
    <h2>上次通过了，这次没过会清零吗？</h2>
    <p class="lab-result" role="status">
      <strong>AI　</strong>{{ enough ? '不会。规则说，之后未通过也保留原来的通过状态。' : '只看这段资料，我还不能确定。' }}
    </p>
    <div class="source" role="group" :style="{ '--ink': colors[selected] }" :aria-label="text">
      <span v-for="(char, i) in text" :key="i" aria-hidden="true"
        :class="{ highlighted: i >= active.start && i < active.end }">{{ char }}<br v-if="char === '。' && i !== text.length - 1" /></span>
    </div>
    <div class="segments" role="group" aria-label="选择片段，在上方原文中查看对应位置">
      <button v-for="(chunk, index) in chunks" :key="index" type="button"
        :style="{ '--ink': colors[index] }" :aria-pressed="index === selected"
        :aria-label="'第 ' + (index + 1) + ' 段，第 ' + (chunk.start + 1) + ' 至 ' + chunk.end + ' 个字符，' + chunk.text"
        @click="selected = index">
        <span aria-hidden="true">0{{ index + 1 }}</span>
        <span class="track" :style="{ '--length': text.length }" aria-hidden="true">
          <i v-for="n in text.length" :key="n" :class="{ included: n > chunk.start && n <= chunk.end }"></i>
        </span>
      </button>
    </div>
    <div class="ranges">
      <label>
        <span>每段最多 <b>{{ size }} 字</b></span>
        <input v-model.number="size" type="range" min="13" max="25" :aria-valuetext="size + ' 字'" />
      </label>
      <label>
        <span>相邻重叠 <b>{{ overlap }} 字</b></span>
        <input v-model.number="overlap" type="range" min="0" max="6" :aria-valuetext="overlap + ' 字'" />
      </label>
    </div>
    <p class="lab-note" role="status">AI 只读高亮的第 {{ selected + 1 }} 段。{{ enough ? '条件和结果都在这一段里。' : '调整分块或点选其他段，让它读到完整规则。' }}</p>
  </div>
</template>

<style scoped>
.chunking { display: flex; flex-direction: column; gap: 14px; }
.source {
  font-size: clamp(15px, 5.15cqw, 22px);
  letter-spacing: .07em;
  line-height: 1.95;
  text-align: center;
}
.highlighted {
  padding: 3px 0;
  color: color-mix(in srgb, var(--ink) 68%, #121f38);
  background: color-mix(in srgb, var(--ink) 14%, white);
}
.segments {
  display: flex;
  flex-direction: column;
  justify-content: center;
  height: 144px;
}
.segments button {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0;
  min-height: 36px;
  max-height: 56px;
  flex: 1;
  color: var(--lab-muted);
  font-size: 16px;
}
.track {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(var(--length), 1fr);
  align-items: center;
  gap: clamp(2px, .6cqw, 4px);
}
i { height: 8px; background: #edf0f7; border-radius: 3px; transition: height .16s, background-color .16s; }
.included { height: 19px; background: var(--ink); }
.segments button:is(:hover, :focus-visible, [aria-pressed=true]) .included { height: 27px; }
.segments button[aria-pressed=true] { font-weight: 600; color: color-mix(in srgb, var(--ink) 70%, #121f38); }
.ranges { display: grid; grid-template-columns: 1fr 1fr; gap: 8%; }
label { min-width: 0; font-size: clamp(14px, 3.3cqw, 17px); }
label span { display: flex; align-items: baseline; justify-content: space-between; }
b { color: var(--lab-accent); font-variant-numeric: tabular-nums; }
input { display: block; width: 100%; height: 28px; margin: 4px 0 0; accent-color: #6076df; cursor: pointer; }
@media (forced-colors: none) {
  input { appearance: none; background: transparent; }
  input::-webkit-slider-runnable-track { height: 5px; border-radius: 4px; background: #e4eaf8; }
  input::-webkit-slider-thumb { appearance: none; width: 17px; height: 17px; margin-top: -6px; border-radius: 50%; background: #6076df; }
  input::-moz-range-track { height: 5px; border-radius: 4px; background: #e4eaf8; }
  input::-moz-range-thumb { width: 17px; height: 17px; border: 0; border-radius: 50%; background: #6076df; }
}
.lab-result { color: #263957; min-height: 3.5em; }
@media (pointer: coarse) {
  .segments { height: 176px; }
  input { height: 38px; }
}
@media (prefers-reduced-motion: reduce) {
  i { transition: none; }
}
</style>
