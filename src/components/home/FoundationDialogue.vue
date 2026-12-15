<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps<{ lesson: number }>();
const follow = ref(false);
const choice = ref(-1);
const version = ref(0);
const subject = ref('明天的考试');
const history = ref(true);
const guessing = computed(() => props.lesson <= 2);
const replies = computed(() => {
  if (props.lesson === 20) return ['放心，明早就送到。', '已到站，送达时间未知。'];
  if (props.lesson === 1) return ['耳机没电了，只好听雨。', '袜子湿了，走一步响一下。'];
  return follow.value ? ['只剩我一个。', '那一共还有 3 人。'] : ['两个人。', '还剩两人。'];
});
const prompt = computed(() => {
  if (props.lesson === 20) return '物流记录　已到站，尚未派送';
  if (props.lesson === 1) return '下雨天，你最先想到什么？';
  return follow.value ? '你也在车上，另外两个人都下车了呢？' : '车上有 3 人，1 人下车，还剩几人？';
});
const feedback = computed(() => {
  if (choice.value < 0) return guessing.value ? '点选你认为是机器的回复。' : '点选一条回复，看看它是否有依据。';
  if (props.lesson === 20) return choice.value === 0 ? '你偏好 A，但“明早”没有依据。偏好和事实要分别检查。' : '你偏好 B。它只说了能核对的事实，没猜送达时间。';
  if (props.lesson === 1) return '本轮 A 扮演机器。写出生活细节并不能证明它亲历过。';
  return follow.value ? '本轮 B 扮演机器。追问暴露了计算错误，但人也可能算错。' : '两人都答对了，试试改变条件。';
});
const sentence = computed(() => props.lesson === 3 ? '我担心' + subject.value : ['我担心考试', '我不担心考试', '考试让我睡不着'][version.value]!);
const fragment = computed(() => sentence.value.split('担心')[1]);
</script>

<template>
  <template v-if="guessing || lesson === 20">
    <p class="lab-prompt">{{ prompt }}</p>
    <div class="responses">
      <button v-for="(text,i) in replies" :key="i" type="button" :aria-pressed="choice === i" @click="choice = i">
        <b>{{ i ? 'B' : 'A' }}</b>{{ text }}
      </button>
    </div>
    <div v-if="lesson === 2" class="lab-options">
      <button type="button" @click="follow = !follow; choice = -1">{{ follow ? '回到原题' : '换个条件追问' }}</button>
    </div>
    <p class="lab-result" role="status">{{ feedback }}</p>
  </template>
  <template v-else-if="lesson === 22">
    <div class="dialogue" aria-live="polite">
      <p :class="{ omitted: !history }">上次　我要无糖豆浆。</p>
      <p>这次　还是老样子。</p>
      <p>{{ history ? '好的，无糖豆浆。' : '你想喝什么？' }}</p>
    </div>
    <div class="lab-options">
      <button v-for="mode in [true, false]" :key="String(mode)" :aria-pressed="mode === history" @click="history = mode">{{ mode ? '带上历史' : '清空历史' }}</button>
    </div>
    <p class="lab-result">本轮输入里{{ history ? '有上次的订单，助手可以照着答' : '没有饮品信息，助手得重新问' }}。</p>
  </template>
  <template v-else>
    <div class="dialogue" aria-live="polite">
      <p>{{ sentence }}</p>
      <small>↓　匹配“担心”，把后面的词放进问句</small>
      <p v-if="fragment">你为什么担心<strong>{{ fragment }}</strong>？</p>
      <p v-else>嗯，请继续说。</p>
    </div>
    <div v-if="lesson === 3" class="lab-options">
      <button v-for="noun in ['明天的考试','错过末班车','下雨']" :key="noun" :aria-pressed="noun === subject" @click="subject = noun">{{ noun }}</button>
    </div>
    <div v-else class="lab-options">
      <button v-for="(item,i) in ['原话','加个“不”','换个说法']" :key="item" :aria-pressed="version === i" @click="version = i">{{ item }}</button>
    </div>
    <p class="lab-result">{{ ['换个说法试试。程序只按关键词套用模板。','它看见了“担心”，却漏掉前面的“不”。','意思相近，缺少关键词就匹配失败。'][version] }}</p>
  </template>
</template>

<style scoped>
.responses { display:grid; grid-template-columns:repeat(2,1fr); gap:12px }
.responses button, .dialogue p { border-radius:14px; padding:14px; background:#f5f7fc; color:#36435e; font-size:clamp(16px,3.7cqw,20px); text-align:left }
.responses button { min-height:135px }
.responses b { display:block; margin-bottom:10px; color:var(--lab-accent) }
.responses button:is(:hover,[aria-pressed=true]) { background:var(--lab-soft); color:var(--lab-accent) }
.responses button[aria-pressed=true] b::after { content:'　✓' }
.dialogue { display:flex; flex-direction:column; gap:13px }
.dialogue p { align-self:flex-end; padding:10px 16px }
.dialogue p:last-child { align-self:flex-start; background:#eaf8f3; color:#1e6356 }
.dialogue small { text-align:center; color:var(--lab-muted); font-size:15px }
.dialogue .omitted { color:var(--lab-muted); text-decoration:line-through }
</style>
