<script setup lang="ts">
import { computed, ref } from 'vue';

// 教学语料的相邻词计数。同一行列出该词之后的全部候选。
const samples = {
  在: { 清晨: 22, 傍晚: 14, 午后: 7, 夜里: 4, 周末: 3 },
  清晨: { 跑步: 24, 散步: 9, 读书: 8, 听歌: 4, 喝茶: 5 },
  傍晚: { 跑步: 9, 散步: 22, 读书: 4, 听歌: 12, 喝茶: 3 },
  午后: { 跑步: 3, 散步: 6, 读书: 15, 听歌: 5, 喝茶: 21 },
  夜里: { 跑步: 2, 散步: 5, 读书: 16, 听歌: 23, 喝茶: 4 },
  周末: { 跑步: 11, 散步: 7, 读书: 17, 听歌: 9, 喝茶: 6 },
} as const;
const context = ref<keyof typeof samples>('在');
const guess = ref('');
const counts = computed(() => Object.entries(samples[context.value]));
const total = computed(() => counts.value.reduce((sum, [, n]) => sum + n, 0));
const choices = computed(() => counts.value.map(([word, count]) => ({
  word, count, probability: Math.round(100 * count / total.value),
})));
const sentence = computed(() => '我喜欢在' + (context.value === '在' ? '' : context.value));
const best = computed(() => choices.value.reduce((a, b) => a.count >= b.count ? a : b));
function continueSentence() {
  if (context.value !== '在' || !Object.hasOwn(samples, guess.value)) return;
  context.value = guess.value as keyof typeof samples;
  guess.value = '';
}
</script>

<template>
  <div class="prediction">
    <h2>你和 AI 会选同一个词吗？</h2>
    <div class="sentence" aria-live="polite">
      {{ sentence }}<span :class="{ filled: guess }">{{ guess || '？' }}</span>
    </div>
    <div class="choices" role="group" :aria-label="'选择「' + context + '」之后的词，概率来自示例词频'">
      <button v-for="({ word, count, probability }, index) in choices" :key="index" type="button"
        :aria-pressed="word === guess"
        :aria-label="guess ? word + '，' + count + ' 次，概率 ' + probability + '%' : word"
        @click="guess = word">
        <span class="probability">{{ guess ? probability + '%' : '?' }}</span>
        <span class="column" :style="{ height: 'calc(var(--unit) * ' + (guess ? count : 9) + ')' }" aria-hidden="true">
          <i v-for="n in 25" :key="n"></i>
        </span>
        <span class="word">{{ word }}</span>
      </button>
    </div>
    <div class="caption">
      <span aria-live="polite">
        <template v-if="guess">{{ guess === best.word ? '猜中了！' : '' }}「{{ context }}」后最常见的是「{{ best.word }}」，占 {{ best.count }}/{{ total }} 次。</template>
        <template v-else>猜猜哪个词最常出现，点一下揭晓概率。</template>
      </span>
      <button v-if="guess && context === '在'" type="button" @click="continueSentence">接着猜 →</button>
    </div>
  </div>
</template>

<style scoped>
.prediction {
  --unit: clamp(4px, 1.1cqw, 6px);
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.sentence {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  font-size: clamp(24px, 6.6cqw, 36px);
  font-weight: 600;
}
.sentence span {
  text-align: center;
  min-width: 2.6em;
  border-radius: 11px;
  background: #eef1ff;
  color: var(--lab-accent);
  text-indent: .35em;
}
.sentence .filled { text-indent: 0; }
.choices {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  height: calc(25 * var(--unit) + 86px);
}
.choices button {
  --ink: #637ae4;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  padding: 0;
  border-radius: 10px;
}
.choices button:nth-child(2) { --ink: #4eb39e; }
.choices button:nth-child(3) { --ink: #a38adb; }
.choices button:nth-child(4) { --ink: #e9a664; }
.choices button:nth-child(5) { --ink: #9aafca; }
.probability { margin-bottom: 7px; font-size: clamp(16px, 4.2cqw, 21px); color: #475b7c; font-variant-numeric: tabular-nums; }
.column {
  width: 64%;
  overflow: hidden;
  display: flex;
  flex-direction: column-reverse;
  transition: height .32s ease-out;
}
.column i { flex: none; height: calc(var(--unit) - 2px); margin-top: 2px; border-radius: 2px; background: var(--ink); }
.word {
  margin-top: 9px;
  padding: 2px 8px;
  font-size: clamp(16px, 4cqw, 20px);
  font-weight: 600;
  border-radius: 8px;
}
.choices button:is(:hover, :focus-visible, [aria-pressed=true]) .word { color: var(--lab-accent); background: #eef1ff; }
.choices:has([aria-pressed=true]) button[aria-pressed=false]:not(:hover) .column { opacity: .48; }
.caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--lab-muted);
  font-size: clamp(14px, 3cqw, 16px);
  min-height: 38px;
}
.caption button { padding: 8px 0; color: var(--lab-accent); flex: none; }
.caption button:hover { text-decoration: underline; }
@media (prefers-reduced-motion: reduce) {
  .column { transition: none; }
}
</style>
