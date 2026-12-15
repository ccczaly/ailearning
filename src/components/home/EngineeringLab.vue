<script setup lang="ts">
import { computed, ref } from 'vue';
import EngineeringFlow from './EngineeringFlow.vue';

defineProps<{ lesson: number }>();
const questions = [
  '同一个助手，换台电脑就跑不动了？', '哪些课该算进学习时长？',
  '助手重启后，还记得上次的课吗？', '学了「负 5 分钟」也能保存吗？',
  '收到回复，进度就一定保存了吗？', '怎样只提交助手的一处修改？',
  '怎样发现助手把时长算多了？', '能给助手加一条学习记录吗？',
];

const inFolder = ref(false);
const modern = ref(false);
const records = ref([
  { title:'提示词', minutes:6, done:true },
  { title:'工具调用', minutes:8, done:false },
  { title:'向量检索', minutes:4, done:false },
]);
const total = computed(() => records.value.reduce((n, r) => n + (r.done ? r.minutes : 0), 0));

const draft = ref('提示词');
const file = ref('');
const restored = ref<string>();
function save() {
  file.value = JSON.stringify({ lesson: draft.value.trim() });
  restored.value = undefined;
}
function restart() {
  draft.value = file.value ? JSON.parse(file.value).lesson : '';
  restored.value = draft.value;
}

const minutes = ref(0);
const validMinutes = (n: number) => Number.isInteger(n) && n >= 1 && n <= 180;
const signedIn = ref(false);
const accepts = ref(false);
const status = computed(() => signedIn.value ? (accepts.value ? '已保存' : '时长无效') : '请先登录');

const edits = ['提示词改成中文', '字号从 14 改到 16'];
const staged = ref<string[]>([]);
const committed = ref<string[]>([]);
function commit() {
  committed.value = [...committed.value, ...staged.value];
  staged.value = [];
}
const onlyDone = ref(false);
const validate = ref(false);
const cases = [
  { name:'空清单', rows:[], expected:'0 分钟' },
  { name:'已学 6 分钟', rows:[{ minutes:6, done:true }], expected:'6 分钟' },
  { name:'未学 8 分钟', rows:[{ minutes:8, done:false }], expected:'0 分钟' },
  { name:'负 5 分钟', rows:[{ minutes:-5, done:true }], expected:'拒绝' },
];
const tests = computed(() => cases.map(({ name, rows, expected }) => {
  const rejected = validate.value && rows.some(r => !validMinutes(r.minutes));
  const sum = rows.reduce((n, r) => onlyDone.value && !r.done ? n : n + r.minutes, 0);
  return { name, expected, actual:rejected ? '拒绝' : sum + ' 分钟' };
}));

const added = ref(6);
const done = ref(false);
const saved = ref<{ minutes:number; done:boolean }[]>([]);
function addRecord() {
  if (!validMinutes(added.value)) return;
  const json = JSON.stringify([...saved.value, { minutes:added.value, done:done.value }]);
  saved.value = JSON.parse(json);
}
const savedTotal = computed(() => saved.value.reduce((n, r) => n + (r.done ? r.minutes : 0), 0));
</script>

<template>
  <h2>{{ questions[lesson - 1] }}</h2>
  <div class="lab-scene">
    <template v-if="lesson === 1">
      <EngineeringFlow :steps="[['folder','运行目录',inFolder ? '课程文件夹' : '桌面'],['code','解释器',modern ? 'Python 3.11' : 'Python 3.8'],['terminal','lab.py',!inFolder ? '找不到文件' : modern ? '启动成功' : '版本过低']]" />
      <div class="lab-options">
        <button :aria-pressed="inFolder" @click="inFolder = !inFolder">{{ inFolder ? '返回桌面' : '进入课程文件夹' }}</button>
        <button :aria-pressed="modern" @click="modern = !modern">切到 Python {{ modern ? '3.8' : '3.11' }}</button>
      </div>
      <p class="lab-result" role="status">运行 <code>python lab.py</code> · <strong>{{ !inFolder ? '先找到脚本' : !modern ? '示例需要 Python 3.11+' : '助手已读到课程清单' }}</strong></p>
    </template>

    <template v-else-if="lesson === 2">
      <p class="lab-note">勾选已完成的课程，每格 1 分钟</p>
      <div class="ledger">
        <label v-for="r in records" :key="r.title">
          <input v-model="r.done" type="checkbox">{{ r.title }}
          <span><i v-for="i in r.minutes" :key="i" :class="{ filled:r.done }"></i></span>
          {{ r.minutes }} 分钟
        </label>
      </div>
      <p class="lab-result" role="status">已完成 <strong>{{ total }} 分钟</strong>，未完成的课程不计时。</p>
    </template>

    <template v-else-if="lesson === 3">
      <label class="field">正在学<input v-model="draft" maxlength="12" placeholder="输入课名" @input="restored = undefined"></label>
      <div class="file"><span>lesson.json</span><code>{{ file || '尚未写入' }}</code></div>
      <div class="lab-options">
        <button class="active" :disabled="!draft.trim()" @click="save">写入文件</button>
        <button @click="restart">重启助手</button>
      </div>
      <p class="lab-result" role="status">{{ restored === undefined ? '重启会清空内存，再读取文件。' : restored ? '从文件读回「' + restored + '」' : '文件为空，课名丢失了。' }}</p>
    </template>

    <template v-else-if="lesson === 4">
      <div class="gauge">
        <b>{{ minutes }} 分钟</b>
        <div><i :style="{ left:(minutes + 20) / 220 * 100 + '%' }"></i></div>
        <span>−20</span><span>有效范围 1–180</span><span>200</span>
      </div>
      <input v-model.number="minutes" type="range" min="-20" max="200" aria-label="调整学习时长">
      <p class="lab-result" role="status"><strong>{{ validMinutes(minutes) ? '可以保存' : '拒绝保存' }}</strong> · {{ minutes < 1 ? '至少要学 1 分钟' : minutes > 180 ? '单次最多记录 180 分钟' : '时长在允许范围内' }}</p>
    </template>

    <template v-else-if="lesson === 5">
      <EngineeringFlow :steps="[['user','保存进度',signedIn ? '已登录' : '访客'],['server','POST',accepts ? '6 分钟' : '0 分钟'],['chat','接口回复',signedIn ? '200 OK' : '401']]" />
      <div class="lab-options">
        <button :aria-pressed="signedIn" @click="signedIn = !signedIn">{{ signedIn ? '退出示例账号' : '登录示例账号' }}</button>
        <button :aria-pressed="accepts" @click="accepts = !accepts">改为 {{ accepts ? 0 : 6 }} 分钟</button>
      </div>
      <p class="lab-result" role="status">回复正文 <strong>{{ status }}</strong>。{{ signedIn && !accepts ? '200 也要检查保存结果。' : '' }}</p>
    </template>

    <template v-else-if="lesson === 6">
      <div class="changes">
        <label v-for="edit in edits" :key="edit">
          <input v-model="staged" :value="edit" type="checkbox" :disabled="committed.includes(edit)">{{ edit }}
          <b>{{ committed.includes(edit) ? '已提交' : staged.includes(edit) ? '已暂存' : '工作区' }}</b>
        </label>
      </div>
      <div class="lab-options"><button class="active" :disabled="!staged.length" @click="commit">提交暂存的 {{ staged.length }} 项</button></div>
      <p class="lab-result" role="status">{{ committed.length ? '版本库已有 ' + committed.length + ' 项修改，未勾选的留在工作区。' : '勾选改动放入暂存区，再提交到版本库。' }}</p>
    </template>

    <template v-else-if="lesson === 7">
      <div class="test-grid">
        <span>测试输入</span><span>预期</span><span>实际</span>
        <template v-for="{ name, expected, actual } in tests" :key="name">
          <span>{{ name }}</span><span>{{ expected }}</span>
          <b :class="{ fail:expected !== actual }">{{ expected === actual ? '✓' : '×' }} {{ actual }}</b>
        </template>
      </div>
      <div class="lab-options">
        <button :aria-pressed="onlyDone" @click="onlyDone = !onlyDone">只算已完成</button>
        <button :aria-pressed="validate" @click="validate = !validate">校验时长</button>
      </div>
      <p class="lab-result" role="status">通过 <strong>{{ tests.filter(t => t.expected === t.actual).length }} / {{ tests.length }}</strong> 项测试</p>
    </template>

    <template v-else>
      <EngineeringFlow :steps="[['file','输入时长',added + ' 分钟'],['db','已存记录',saved.length + ' 条'],['terminal','已学总计',savedTotal + ' 分钟']]" />
      <input v-model.number="added" type="range" min="0" max="30" aria-label="新记录的时长">
      <div class="lab-options">
        <label><input v-model="done" type="checkbox">已完成</label>
        <button class="active" :disabled="!validMinutes(added)" @click="addRecord">保存并读回</button>
      </div>
      <p class="lab-result" role="status">{{ !added ? '时长为零，无法保存。' : !saved.length ? '调好时长，试着保存一条记录。' : saved.at(-1)?.done ? '已完成，累计时长增加。' : '记录已保存，未完成不计时。' }}</p>
    </template>
  </div>
</template>

<style scoped>
h2 { margin-bottom:22px; }
label { display:flex; gap:9px; align-items:center; font-size:16px; cursor:pointer; }
input[type=checkbox] { margin:0; width:18px; height:18px; accent-color:var(--lab-accent); }
.ledger, .changes { display:grid; gap:22px; }
.ledger label, .changes label { display:grid; grid-template-columns:18px 4.5em 1fr auto; }
.ledger span { display:grid; grid-template-columns:repeat(8,1fr); gap:3px; }
.ledger i { background:#e6eaf4; height:30px; border-radius:4px; }
.ledger i.filled { background:#7086e5; }
.changes label { grid-template-columns:18px 1fr auto; min-height:38px; }
.changes b { font-size:14px; color:var(--lab-accent); }
.field input { flex:1; min-width:0; padding:7px 12px; border:1px solid #d3daeb; border-radius:8px; }
.file { display:grid; gap:8px; padding:14px 18px; background:#f5f7fc; border-radius:10px; color:var(--lab-accent); }
code { font:15px/1.6 Consolas,monospace; overflow-wrap:anywhere; color:#334363; }
.gauge { display:flex; flex-wrap:wrap; justify-content:space-between; row-gap:14px; color:var(--lab-muted); }
.gauge b { width:100%; text-align:center; font-size:30px; color:var(--lab-accent); }
.gauge div { width:100%; height:26px; position:relative; background:#fbe5d6; border-radius:6px; }
.gauge div::before { content:''; position:absolute; inset:0 9.09% 0 9.55%; background:#b8ebdd; }
.gauge i { position:absolute; top:-5px; bottom:-5px; width:3px; background:#435bc7; }
.test-grid { display:grid; grid-template-columns:1.2fr 1fr 1fr; gap:9px; font-size:clamp(14px,3.5cqw,17px); }
.test-grid span:nth-child(-n+3) { font-size:14px; color:var(--lab-muted); }
.test-grid b { color:var(--lab-green); }
.test-grid .fail { color:var(--lab-warm); }
button:disabled { opacity:.5; cursor:default; }
</style>
