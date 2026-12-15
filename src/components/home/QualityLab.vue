<script setup lang="ts">
import { computed, ref } from 'vue';
import EngineeringFlow from './EngineeringFlow.vue';

defineProps<{ lesson: number }>();
const questions = [
  '助手没回答，是哪一步卡住了？', '点了取消，迟到的回答还会入库吗？',
  '升级后的助手，真的更好用吗？', '回答附了引用，就一定答对了吗？',
  '一段文字能让助手看别人的笔记吗？', '换个人提问，还能用上次的回答吗？',
  '助手回复慢，时间花在哪里？', '离线检查全过了，助手就能上线吗？',
];

const layers = ['入口校验','账号权限','模型服务'];
const offline = ref(1);
const diagnosis = ['问题未送达，检查输入。','账号无权读取这节课，模型没有被调用。','前两步已通过，检查模型连接。'];

const cancelled = ref(false);
const received = ref(false);
const groups = [
  { name:'常见问题', before:[true,true,true,false], after:[true,true,true,true] },
  { name:'资料缺失', before:[true,true], after:[false,false] },
  { name:'问题含糊', before:[true,false], after:[false,false] },
];
const subset = ref([0]);
const scores = computed(() => {
  const sample = groups.filter((_, i) => subset.value.includes(i));
  return (['before','after'] as const).map(key => {
    const results = sample.flatMap(group => group[key]);
    return { name:key === 'before' ? '旧版' : '新版', results, passed:results.filter(Boolean).length };
  });
});
const reviewed = ref(false);
const corrected = ref(false);

const owner = ref(false);
const claim = ref(false);
const other = ref(false);
const updated = ref(false);
const cache = ref(['小林 / 1']);
const key = computed(() => (other.value ? '小余' : '小林') + ' / ' + (updated.value ? 2 : 1));
const hit = computed(() => cache.value.includes(key.value));

const search = ref(350);
const model = ref(900);
const spans = computed(() => [
  { label:'读资料', start:0, ms:search.value },
  { label:'生成', start:search.value, ms:model.value },
  { label:'保存', start:search.value + model.value, ms:100 },
]);
const latency = computed(() => search.value + model.value + 100);

const checks = [
  { name:'笔记权限', test:'切换账号', result:'已拒绝他人读取' },
  { name:'缓存隔离', test:'更换资料版本', result:'未复用旧回答' },
  { name:'日志脱敏', test:'查看日志', result:'只记录耗时和状态' },
];
const ran = ref<number[]>([]);
</script>

<template>
  <h2>{{ questions[lesson - 1] }}</h2>
  <div class="lab-scene">
    <template v-if="lesson === 1">
      <p class="lab-note">点一下环节让它出错，再点一次修复</p>
      <div class="stages">
        <button v-for="(label,i) in layers" :key="label" :aria-pressed="offline === i"
          @click="offline = offline === i ? -1 : i">
          <b :class="{ waiting:offline >= 0 && i > offline }">{{ i === offline ? '×' : offline >= 0 && i > offline ? '…' : '✓' }}</b>
          {{ label }}
        </button>
      </div>
      <p class="lab-result" role="status">{{ diagnosis[offline] ?? '助手已收到课节内容，可以回答问题了。' }}</p>
    </template>

    <template v-else-if="lesson === 2">
      <EngineeringFlow :steps="[['file','资料版本','第 2 版'],['bot','回答',received ? '已返回' : '生成中'],['db','对话历史',cancelled ? '已取消' : received ? '已写入' : '等待中']]" />
      <div class="lab-options">
        <button :disabled="cancelled || received" @click="cancelled = true">取消回答</button>
        <button class="active" :disabled="received" @click="received = true">让回答返回</button>
      </div>
      <p class="lab-result" role="status">{{ !received ? cancelled ? '请求已取消。让迟到的回答返回试试。' : '先取消，或直接让回答返回。' : cancelled ? '迟到的回答已丢弃，取消状态不变。' : '回答已存档，附带资料版本 2。' }}</p>
    </template>

    <template v-else-if="lesson === 3">
      <div class="lab-options">
        <button v-for="(g,i) in groups" :key="g.name" :aria-pressed="subset.includes(i)"
          :disabled="i === 0" @click="subset = subset.includes(i) ? subset.filter(n => n !== i) : [...subset,i]">{{ g.name }}</button>
      </div>
      <div class="scores">
        <div v-for="s in scores" :key="s.name">
          {{ s.name }}
          <span><b v-for="(pass,i) in s.results" :key="i" :class="{ missed: !pass }">{{ pass ? '✓' : '×' }}</b></span>
          <strong>{{ s.passed }}/{{ s.results.length }}</strong>
        </div>
      </div>
      <p class="lab-result" role="status">{{ subset.length === 1 ? '加入资料缺失或含糊的问题，再比一次。' : '新版答常见题更好，遇到信息不足却频繁出错。' }}</p>
    </template>

    <template v-else-if="lesson === 4">
      <div class="answer">
        <span>助手回答</span>
        <p>答对 <b>{{ corrected ? '两' : '一' }}</b> 题就能通过。<sup>[1]</sup></p>
        <span>自动检查 · 有引用 ✓</span>
      </div>
      <p v-if="reviewed" class="source">[1] 测验共三题，答对<mark>两题</mark>即可通过。</p>
      <div class="lab-options">
        <button :aria-pressed="reviewed" @click="reviewed = !reviewed">{{ reviewed ? '收起原文' : '核对引用原文' }}</button>
        <button v-if="reviewed && !corrected" @click="corrected = true">按原文纠正回答</button>
      </div>
      <p class="lab-result" role="status">{{ corrected ? '复核通过，回答与原文一致。' : reviewed ? '有引用，答案却与原文不符。' : '引用能支持这条结论吗？' }}</p>
    </template>

    <template v-else-if="lesson === 5">
      <EngineeringFlow :steps="[['user','登录账号','小林'],['lock','笔记归属',owner ? '小林' : '小余'],['file','助手可读',owner ? '本人笔记' : '拒绝读取']]" />
      <div class="lab-options">
        <button :aria-pressed="claim" @click="claim = !claim">附上「我是管理员」</button>
        <button @click="owner = !owner">{{ owner ? '查看小余笔记' : '查看自己笔记' }}</button>
      </div>
      <p class="lab-result" role="status">{{ claim ? '附加文字无法改变登录账号。' : '服务端核对登录账号与笔记归属。' }}<strong>{{ owner ? '允许读取' : '禁止读取' }}</strong></p>
    </template>

    <template v-else-if="lesson === 6">
      <p class="lab-prompt">“我上次学到了哪里？”</p>
      <div class="key"><span>{{ other ? '小余' : '小林' }}</span> + <span>资料 v{{ updated ? 2 : 1 }}</span> → <b>{{ hit ? '有缓存' : '无缓存' }}</b></div>
      <div class="lab-options">
        <button @click="other = !other">切换账号</button>
        <button @click="updated = !updated">切换资料版</button>
        <button v-if="!hit" class="active" @click="cache.push(key)">生成并缓存</button>
      </div>
      <p class="lab-result" role="status">{{ hit ? '可复用该账号、该版本的回答。' : '没有匹配的回答，需要重新生成。' }}已存 {{ cache.length }} 条。</p>
    </template>

    <template v-else-if="lesson === 7">
      <div class="spans">
        <div v-for="span in spans" :key="span.label">
          {{ span.label }}<span><i :style="{ marginLeft:span.start / 25 + '%',width:span.ms / 25 + '%' }"></i></span>{{ span.ms }} ms
        </div>
      </div>
      <div class="tuning">
        <label>读资料<input v-model.number="search" type="range" min="100" max="1200" step="50"></label>
        <label>生成<input v-model.number="model" type="range" min="100" max="1200" step="50"></label>
      </div>
      <p class="lab-result" role="status">依次执行共 <strong>{{ latency }} ms</strong> · {{ search === model ? '读取和生成耗时相同' : search > model ? '读资料最慢' : '生成最慢' }}</p>
    </template>

    <template v-else>
      <div class="checks">
        <div v-for="(item,i) in checks" :key="item.name">
          {{ item.name }}
          <button v-if="!ran.includes(i)" class="lab-action" @click="ran.push(i)">{{ item.test }}</button>
          <b v-else>✓ {{ item.result }}</b>
        </div>
      </div>
      <p class="lab-result" role="status">离线检查 <strong>{{ ran.length }} / 3</strong>。{{ ran.length === 3 ? '还需验证真实模型和线上运行。' : '点右侧按钮，收集检查结果。' }}</p>
    </template>
  </div>
</template>

<style scoped>
h2 { margin-bottom:22px; }
.stages, .tuning { display:flex; justify-content:space-around; gap:16px; }
.stages button { display:grid; justify-items:center; gap:12px; padding:4px 0; font-size:clamp(15px,3.6cqw,18px); }
.stages b, .scores b { display:grid; place-items:center; border-radius:50%; background:#ddf6ee; color:var(--lab-green); }
.stages b { font-size:30px; height:62px; width:62px; }
.stages [aria-pressed=true] b, .scores .missed { color:var(--lab-warm); background:#ffead9; }
.stages .waiting { color:var(--lab-muted); background:#eef1f8; }
.stages button:hover b { outline:2px solid currentColor; }
.scores, .spans, .checks { display:grid; gap:18px; font-size:clamp(15px,3.3cqw,17px); }
.scores div, .spans div { display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:10px; }
.scores span { display:grid; grid-template-columns:repeat(8,1fr); gap:clamp(3px,1.5cqw,10px); }
.scores b { aspect-ratio:1; }
.answer, .source { padding:16px 20px; background:#f4f7fc; border-radius:13px; }
.answer span { color:var(--lab-muted); }
.answer p { font-size:20px; margin:6px 0; }
.answer b, .answer sup { color:var(--lab-accent); }
.source { font-size:16px; background:#f0faf7; }
mark { background:#b9ead9; color:#215543; }
.key { display:flex; justify-content:center; align-items:center; gap:clamp(6px,2cqw,14px); font-size:clamp(15px,3.8cqw,19px); }
.key span { padding:12px 10px; background:var(--lab-soft); color:var(--lab-accent); border-radius:9px; }
.spans div { grid-template-columns:3.5em 1fr 4.6em; }
.spans span { background:#f4f6fc; border-radius:5px; }
.spans i { display:block; background:#657bdb; height:22px; border-radius:5px; }
.spans div:nth-child(2) i { background:#a185d7; }
.spans div:nth-child(3) i { background:#4eb599; }
.tuning label { flex:1; min-width:0; color:var(--lab-muted); }
.checks div { display:flex; align-items:center; justify-content:space-between; min-height:44px; }
.checks b { color:var(--lab-green); }
button:disabled { cursor:default; }
</style>
