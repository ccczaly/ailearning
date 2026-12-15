<script setup lang="ts">
import { computed, ref } from 'vue';

defineProps<{ lesson: number }>();
const headings: Record<number, string> = {
  1: '改一个词，Python 会收到什么？', 2: '为什么等了半天，AI 都没回话？',
  3: '怎样让 AI 把解释讲得更简单？', 4: 'AI 怎么知道你的课几点开始？',
  7: 'AI 回了一句话，日历能读懂吗？', 8: 'AI 编了个时间，能直接保存吗？',
  9: 'AI 的一句话是怎么拼出来的？', 10: '说到一半停了，重试会重复吗？',
  11: '从网页提问，谁去找模型？', 12: '回答很流畅，就能交付了吗？',
};
const words = { 春雨: '细雨润新芽', 星光: '星河落满窗', 小猫: '猫爪踏梅花' };
const subject = ref<keyof typeof words>('春雨');
const sent = ref(false);
const keySet = ref(false);
const timeout = ref(1);
const choices = ref([false, false]);
const simple = computed(() => choices.value[0]);
const extra = computed(() => choices.value[1]);
const response = computed(() => simple.value
  ? 'AI 像一个读过很多故事、能帮你接着写的小伙伴。'
  : '语言模型会根据上下文预测后续词元的概率分布。');
const outputMode = ref(0);
const time = ref('25:70');
const validTime = computed(() => /^([01]\d|2[0-3]):[0-5]\d$/.test(time.value));
const fragments = ['春天', '到了，', '窗外的', '樱花', '开了。'];
const received = ref(1);
const stopped = ref(false);
const step = ref(0);
const pipeline = ['网页', 'Python', '模型', 'Python', '网页'];
const events = ['网页准备发送「帮我解释 AI」。', 'Python 收到问题，组装消息。', '模型生成回答。', 'Python 从响应里取出正文。', '网页显示「AI 可以从例子中学习规律」。'];
const cases = [
  ['问今天的课', '今天 9 点学 Python。', '今天 9 点学 Python。'],
  ['问没排课的周日', '周日上午 9 点上课。', '周日没有安排课程。'],
  ['课表读取失败', '今天没有课。', '课表暂时不可用，请重试。'],
];
const version = ref(1);
const test = ref(0);
</script>
<template>
  <div class="lab-scene">
    <h2>{{ headings[lesson] }}</h2>
    <template v-if="lesson === 1">
      <div class="lab-options">
        <button v-for="(_, word) in words" :key="word" :aria-pressed="word === subject" @click="subject = word; sent = false">{{ word }}</button>
      </div>
      <div class="code" aria-label="Python 教学伪代码">
        <div>prompt = <em>"用{{ subject }}写一句五言诗"</em></div>
        <div>reply = ask_ai(prompt)</div><div>print(reply)</div>
      </div>
      <div class="lab-options"><button class="lab-action" @click="sent = true" :disabled="sent">运行示例 ▷</button></div>
      <p class="lab-result" role="status"><strong>Python 输出　</strong>{{ sent ? words[subject] : '等待发送' }}</p>
    </template>
    <template v-else-if="lesson === 2">
      <p class="lab-prompt">助手需要 3 秒生成回答</p>
      <div class="ticks">
        <span v-for="i in 5" :key="i" :class="{ lit: keySet && i <= timeout && i <= 3 }">{{ i }} 秒</span>
      </div>
      <div class="lab-options"><button :aria-pressed="keySet" @click="keySet = !keySet">{{ keySet ? '已配置示例 Key ✓' : '配置示例 Key' }}</button></div>
      <label>最多等 {{ timeout }} 秒<input type="range" min="1" max="5" v-model.number="timeout"></label>
      <p role="status" class="lab-result">{{ !keySet ? '未配置凭据，请求还没有发出。' : timeout < 3 ? '回答还没生成，客户端就超时了。' : '已收到 AI 的完整回答。' }}</p>
    </template>
    <template v-else-if="lesson === 3 || lesson === 4">
      <p class="lab-prompt">{{ lesson === 3 ? '给我讲讲语言模型。' : '今天上什么课？' }}</p>
      <div class="lab-options">
        <button v-for="(label,i) in (lesson === 3 ? ['讲给小学生听','举个例子'] : ['附上今天的课表','按「时间 · 课程」输出'])"
          :key="label" :aria-pressed="choices[i]" @click="choices[i] = !choices[i]">{{ label }}</button>
      </div>
      <div class="prompt-source">{{ lesson === 3 ? (simple ? '听众 · 小学生' : '听众 · 未指定') + (extra ? '　附示例' : '') : (simple ? '课表　周一上午 9 点，Python 入门' : '资料　未提供') }}</div>
      <div class="lab-result" role="status"><strong>AI　</strong>
        <template v-if="lesson === 3">{{ response }}{{ extra ? '比如看到“天上飘着”，它可能会接“白云”。' : '' }}</template>
        <template v-else>{{ simple ? (extra ? '09:00 · Python 入门' : '今天上午九点有一节 Python 入门课。') : (extra ? '待确认 · 请提供课表' : '请先发给我今天的课表。') }}</template>
      </div>
    </template>
    <template v-else-if="lesson === 7 || lesson === 8">
      <div class="code">
        <template v-if="lesson === 7 && !outputMode">明早九点学 Python。</template>
        <template v-else>{ "course": <em>"Python"</em>,<br>　"time": <em>"{{ lesson === 7 ? '09:00' : time }}"</em> }</template>
      </div>
      <div v-if="lesson === 7" class="lab-options">
        <button v-for="(name,i) in ['自然语言','指定 JSON 字段']" :key="name" :aria-pressed="outputMode === i" @click="outputMode = i">{{ name }}</button>
      </div>
      <div v-else class="lab-options">
        <button v-for="value in ['25:70','9点','09:00']" :key="value" :aria-pressed="time === value" @click="time = value">{{ value }}</button>
      </div>
      <p role="status" class="lab-result"><strong>日历预览　</strong>{{ (lesson === 7 ? !!outputMode : validTime) ? '09:00　Python 入门 ✓' : (lesson === 7 ? '读取失败，缺少 time 字段。' : '时间需要使用有效的 HH:mm 格式，已拦截。') }}</p>
    </template>
    <template v-else-if="lesson === 9 || lesson === 10">
      <div class="stream">
        <span v-for="(part,i) in fragments" :key="part" :class="{ visible: i < received }">{{ part }}</span>
      </div>
      <p class="lab-result" role="status"><strong>AI　</strong>{{ fragments.slice(0, received).join('') }}<span v-if="!stopped && received < 5" class="cursor"></span></p>
      <div class="lab-options">
        <button :disabled="stopped || received === 5" @click="received++">接收下一段</button>
        <button v-if="lesson === 10 && !stopped" :disabled="received === 5" @click="stopped = true">停止</button>
        <button v-if="stopped" @click="stopped = false; received = 1">清空并重试</button>
      </div>
      <p class="lab-note">{{ stopped ? '已停止，已收内容保留。' : received === 5 ? '回答已完整接收。' : '已拼接 ' + received + ' / 5 段' }}</p>
    </template>
    <template v-else-if="lesson === 11">
      <div class="ticks"><span v-for="(label,i) in pipeline" :key="i" :class="{lit: i <= step}">{{ label }}</span></div>
      <p role="status" class="lab-result">{{ events[step] }}</p>
      <button class="lab-action" :disabled="step === 4" @click="step++">{{ ['发送问题','调用模型','返回响应','显示回答','已送达'][step] }}</button>
    </template>
    <template v-else>
      <div class="lab-options">
        <button v-for="(item,i) in cases" :key="i" :aria-pressed="test === i" @click="test = i">{{ item[0] }}</button>
      </div>
      <div class="prompt-source">{{ ['课表 · 今天 09:00 Python','课表 · 周日无课','接口 · 读取失败'][test] }}</div>
      <p class="lab-result" role="status"><strong>AI　</strong>{{ cases[test]?.[version] }}　{{ test && version === 1 ? '与证据不符' : '✓' }}</p>
      <div class="lab-options">
        <button v-for="i in 2" :key="i" :aria-pressed="version === i" @click="version = i">{{ i === 1 ? '原版' : '先核对课表' }}</button>
      </div>
    </template>
  </div>
</template>
<style scoped>
.code, .prompt-source { background:#f6f8fc; border-radius:14px; padding:20px; }
.code { font:clamp(14px,3.4cqw,18px)/1.95 Consolas,monospace; color:#415681; }
.code em { color:var(--lab-green); font-style:normal; }
.ticks { display:flex; gap:5px; margin-block:18px; }
.ticks span { flex:1; text-align:center; color:var(--lab-muted); font-size:clamp(13px,3.4cqw,17px); }
.ticks span::before { content:''; display:block; height:34px; margin-bottom:8px; background:#eff3fc; border-radius:6px; transition:background .2s; }
.ticks .lit::before { background:#6178dc; }
.stream { display:flex; flex-wrap:wrap; gap:6px; margin-block:22px; }
.stream span { padding:7px 10px; border-radius:8px; background:#f2f5fa; color:#657691; font-size:clamp(16px,4cqw,22px); }
.stream .visible { background:#e3f7f0; color:#16604f; }
.cursor { display:inline-block; margin-left:5px; width:2px; height:1em; vertical-align:middle; background:var(--lab-accent); }
</style>
