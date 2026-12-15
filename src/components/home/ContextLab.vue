<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps<{ lesson: number }>();
const headings: Record<number, string> = {
  5: '为什么第二次提问，AI 就忘了？', 6: '再多给 AI 两格，它能想起来吗？',
  14: '再聊几句，AI 会忘了我的偏好吗？', 15: '把聊天记录压短，还能点对饮料吗？',
};
const messages = [
  { text: '我不喝咖啡，喜欢热茶。', short: '爱热茶，忌咖啡', cost: 4, color: '#6178db' },
  { text: '我在苏州上学。', short: '苏州', cost: 2, color: '#48ae96' },
  { text: '今天要上两节课。', short: '两节课', cost: 3, color: '#a184d8' },
  { text: '下课以后还要去图书馆。', short: '去图书馆', cost: 4, color: '#dc954a' },
];
const limit = ref(props.lesson === 6 ? 7 : 9);
const count = ref(props.lesson === 14 ? 2 : props.lesson === 15 ? 4 : 3);
const history = ref(props.lesson !== 5);
const compress = ref(false);
const windowData = computed(() => {
  let left = limit.value;
  // 取能完整放下的最新连续消息，格数只表示本例分配给历史消息的容量。
  return messages.slice(0, count.value).reverse().map(m => {
    const cost = compress.value ? 1 : m.cost;
    left -= cost;
    return { ...m, cost, kept: history.value && left >= 0 };
  }).reverse();
});
const used = computed(() => windowData.value.reduce((n, m) => n + (m.kept ? m.cost : 0), 0));
</script>
<template>
  <div class="lab-scene">
    <h2>{{ headings[lesson] }}</h2>
    <div class="messages">
      <div v-for="m in windowData" :key="m.text" :class="{ outside: !m.kept }">
        <i :style="{ background: m.color }"></i>
        <span>{{ compress ? m.short : m.text }}</span>
        <small>{{ m.kept ? m.cost + ' 格' : '未带入' }}</small>
      </div>
    </div>
    <div>
      <p class="lab-note">发送给 AI 的历史消息　{{ used }} / {{ limit }} 格</p>
      <div class="memory" aria-hidden="true">
        <template v-for="m in windowData" :key="m.text">
          <i v-for="i in m.kept ? m.cost : 0" :key="i" :style="{background: m.color}"></i>
        </template>
        <i v-for="i in limit - used" :key="i"></i>
      </div>
    </div>
    <div v-if="lesson === 14" class="lab-options">
      <button :disabled="count <= 1" @click="count--">撤回一句</button>
      <button class="lab-action" :disabled="count === messages.length" @click="count++">再聊一句</button>
    </div>
    <label v-else-if="lesson === 6">历史容量<input type="range" v-model.number="limit" min="4" max="12" /></label>
    <div v-else-if="lesson === 5" class="lab-options">
      <button :aria-pressed="!history" @click="history = false">只发新问题</button>
      <button :aria-pressed="history" @click="history = true">带上对话记录</button>
    </div>
    <div v-else class="lab-options">
      <button :aria-pressed="!compress" @click="compress = false">保留原文</button>
      <button :aria-pressed="compress" @click="compress = true">提炼要点</button>
    </div>
    <div class="lab-result" role="status">我想点杯喝的，你推荐什么？<br>
      <strong>AI　</strong>{{ windowData[0]?.kept ? '记得你喜欢热茶，来杯热龙井吧。' : '你喜欢喝茶还是咖啡？' }}
    </div>
  </div>
</template>
<style scoped>
.messages { display:grid; gap:10px; min-height:114px; align-content:start; }
.messages div { display:flex; gap:10px; align-items:center; }
.messages i { width:10px; height:10px; border-radius:50%; flex:none; }
.messages small { margin-left:auto; color:var(--lab-muted); flex:none; }
.outside span { text-decoration:line-through; color:var(--lab-muted); }
.memory { display:flex; gap:5px; margin-top:10px; }
.memory i { flex:1; height:26px; border-radius:5px; background:#edf1fa; transition:background .2s; }
</style>
