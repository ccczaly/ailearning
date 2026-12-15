<script setup lang="ts">
import { computed, ref } from 'vue';
import EngineeringFlow from './EngineeringFlow.vue';

defineProps<{ lesson: number }>();
const questions = [
  '改了端口，为什么助手还在原处？', '怎样给助手钥匙，打包时又不带走？',
  '一份程序能启动几个助手？', '前端找不到助手，请求去了哪儿？',
  '学习记录误删了，能找回来吗？', '助手退回旧版，新加的列会消失吗？',
  '助手还在运行，就能接新问题吗？', '新版助手一上线就出错，怎么办？',
];

const port = ref(8080);
const runningPort = ref(8080);
const bundled = ref(true);
const injected = ref(false);

const version = ref(1);
const instances = ref([1]);
const routed = ref(false);

const rows = ref(3);
const backup = ref(0);
const recovered = ref(false);
function restore() {
  rows.value = backup.value;
  recovered.value = true;
}
const migrated = ref(false);
const upgraded = ref(false);

const live = ref(true);
const database = ref(false);
const ready = computed(() => live.value && database.value);

const traffic = ref(2);
const fixed = ref(false);
const failures = computed(() => fixed.value ? 0 : traffic.value);
</script>

<template>
  <h2>{{ questions[lesson - 1] }}</h2>
  <div class="lab-scene">
    <template v-if="lesson === 1">
      <EngineeringFlow :steps="[['file','端口配置',String(port)],['terminal','启动时读取',String(runningPort)],['bot','助手地址',':' + runningPort]]" />
      <div class="lab-options">
        <button @click="port = port === 8080 ? 9090 : 8080">配置改为 {{ port === 8080 ? 9090 : 8080 }}</button>
        <button :disabled="runningPort === port" class="active" @click="runningPort = port">重启助手</button>
      </div>
      <p class="lab-result" role="status">{{ runningPort === port ? '启动时读取的端口和配置一致。' : '配置已改，重启后才会读到新端口。' }}</p>
    </template>

    <template v-else-if="lesson === 2">
      <EngineeringFlow :steps="[['box','程序镜像',bundled ? '代码 + 密钥' : '只有代码'],['lock','启动时',injected ? '注入密钥' : '未注入'],['bot','模型调用',bundled || injected ? '可用' : '缺少密钥']]" />
      <div class="lab-options">
        <button :aria-pressed="!bundled" @click="bundled = !bundled">从镜像移除密钥</button>
        <button :aria-pressed="injected" @click="injected = !injected">启动时注入</button>
      </div>
      <p class="lab-result" role="status">{{ bundled ? '每个拿到镜像的人也会拿到密钥。' : injected ? '镜像只含代码，运行时再给助手密钥。' : '助手缺少密钥，试试在启动时提供。' }}</p>
    </template>

    <template v-else-if="lesson === 3">
      <div class="factory">
        <div class="image"><b>镜像 v{{ version }}</b></div>
        <span aria-hidden="true">→</span>
        <div class="instances">
          <button v-for="(v,i) in instances" :key="i" :class="{ second:v === 2 }"
            :aria-label="'停止第 ' + (i+1) + ' 个助手'" @click="instances.splice(i,1)">v{{ v }} ×</button>
          <span v-if="!instances.length" class="lab-note">暂无实例</span>
        </div>
      </div>
      <div class="lab-options">
        <button @click="version = 3 - version">切换镜像版本</button>
        <button class="active" :disabled="instances.length === 4" @click="instances.push(version)">启动新助手</button>
      </div>
      <p class="lab-result" role="status">运行中 <strong>{{ instances.length }} 个</strong>。点 × 停止实例，镜像仍保留。</p>
    </template>

    <template v-else-if="lesson === 4">
      <EngineeringFlow :steps="[['user','浏览器','/api/ask'],['server','前端容器',routed ? '转发到助手' : '转发给自己'],[routed ? 'bot' : 'server','请求到达',routed ? '助手容器' : '前端容器']]" />
      <div class="lab-options">
        <button :aria-pressed="!routed" @click="routed = false">localhost:8080</button>
        <button :aria-pressed="routed" @click="routed = true">assistant:8080</button>
      </div>
      <p class="lab-result" role="status">{{ routed ? '用同一网络里的服务名，助手收到了问题。' : 'localhost 指向前端容器自己，找不到助手。' }}</p>
    </template>

    <template v-else-if="lesson === 5">
      <div class="volumes">
        <div v-for="(count,i) in [rows, backup]" :key="i">
          <div class="stack"><i v-for="row in count" :key="row"></i></div>
          {{ i ? '独立备份' : '学习记录' }} · {{ count }} 条
        </div>
      </div>
      <div class="lab-options">
        <button :disabled="!rows || rows === backup" @click="backup = rows; recovered = false">备份</button>
        <button :disabled="!rows" @click="rows = 0; recovered = false">模拟误删</button>
        <button :disabled="!backup || !!rows" @click="restore">恢复备份</button>
      </div>
      <p class="lab-result" role="status">{{ recovered ? '读回 3 条记录，恢复验证通过。' : !rows ? backup ? '原记录已删除，备份还在。' : '未做备份，没有可恢复的副本。' : backup ? '副本已独立保存，试试误删原记录。' : '先给学习记录留一个副本。' }}</p>
    </template>

    <template v-else-if="lesson === 6">
      <table>
        <caption>课程数据表</caption>
        <thead><tr><th>编号</th><th>课程</th><th v-if="migrated">时长</th></tr></thead>
        <tbody><tr><td>01</td><td>RAG</td><td v-if="migrated">6 分钟</td></tr></tbody>
      </table>
      <div class="lab-options">
        <button :disabled="migrated" @click="migrated = true">新增时长列</button>
        <button @click="upgraded = !upgraded">{{ upgraded ? '退回旧版' : '切到新版' }}</button>
      </div>
      <p class="lab-result" role="status"><strong>{{ upgraded ? '新版' : '旧版' }}助手</strong> · {{ upgraded ? migrated ? '读到课程 RAG，默认时长 6 分钟。' : '读取失败，数据表还缺少时长列。' : migrated ? '只读课名 RAG，新增的时长列仍保留。' : '读到课名 RAG。' }}</p>
    </template>

    <template v-else-if="lesson === 7">
      <div class="probes">
        <div v-for="(ok,i) in [live,ready]" :key="i">
          <b :class="{ ok }">{{ ok ? '✓' : '×' }}</b>
          {{ i ? '就绪检查' : '存活检查' }}
          <code>{{ i ? '/ready' : '/live' }}</code>
        </div>
      </div>
      <div class="lab-options">
        <button :aria-pressed="live" @click="live = !live">{{ live ? '停止' : '启动' }}助手</button>
        <button :aria-pressed="database" @click="database = !database">{{ database ? '断开' : '连接' }}数据库</button>
      </div>
      <p class="lab-result" role="status">{{ !live ? '进程已停止，两项检查均无响应。' : ready ? '助手和数据库都正常，可以接收新问题。' : '进程存活，但数据库断开，暂停接收新问题。' }}</p>
    </template>

    <template v-else>
      <div class="traffic">
        <div v-for="(count,i) in [10 - traffic,traffic]" :key="i">
          {{ i ? '新版' : '旧版' }}
          <span><b v-for="n in count" :key="n" :class="{ failed:i && !fixed }">{{ i && !fixed ? '×' : '✓' }}</b></span>
          {{ count }} 次
        </div>
      </div>
      <label>新版分到 {{ traffic * 10 }}% 的请求
        <input v-model.number="traffic" type="range" min="0" max="10">
      </label>
      <div class="lab-options">
        <button :disabled="!traffic" @click="traffic = 0">全部切回旧版</button>
        <button :disabled="fixed" @click="fixed = true">修复新版</button>
      </div>
      <p class="lab-result" role="status"><strong>{{ 10 - failures }} / 10 次成功</strong> · {{ failures ? '新版报错，先切回兼容的旧版。' : !traffic ? '当前只有旧版接收请求。' : '新版已恢复，可逐步增加流量。' }}</p>
    </template>
  </div>
</template>

<style scoped>
h2 { margin-bottom:22px; }
.factory, .volumes, .probes { display:flex; align-items:center; justify-content:space-evenly; gap:10px; text-align:center; }
.image { display:grid; place-items:center; background:#ede8fc; color:#704cb0; width:100px; height:100px; border-radius:16px; }
.factory > span { font-size:27px; color:var(--lab-muted); }
.instances { display:grid; grid-template-columns:repeat(2,1fr); width:48%; max-width:196px; gap:8px; min-height:104px; grid-template-rows:repeat(2,48px); }
.instances span { grid-column:1/-1; grid-row:1/-1; align-self:center; }
.instances button { color:#215f54; background:#d9f4ec; border-radius:10px; }
.instances button.second { color:#495ec5; background:var(--lab-soft); }
.instances button:hover { outline:2px solid currentColor; }
.stack { width:100px; height:94px; margin:0 auto 12px; display:flex; flex-direction:column-reverse; gap:5px; background:#f6f8fc; border-radius:6px; }
.stack i { background:#7389e1; border-radius:6px; height:28px; }
.volumes > div + div i { background:#51b59d; }
table { border-collapse:collapse; text-align:left; }
caption { color:var(--lab-muted); padding-bottom:9px; }
th,td { padding:9px 14px; background:#f6f8fc; }
th { background:#edf1fa; }
tr > :nth-child(3) { color:var(--lab-accent); background:#ebeaff; }
.probes b { display:grid; place-items:center; border-radius:50%; background:#ffead9; color:var(--lab-warm); height:58px; width:58px; margin:0 auto 10px; font-size:30px; }
.probes .ok { color:var(--lab-green); background:#ddf6ee; }
code { display:block; color:var(--lab-muted); font:14px/1.6 Consolas,monospace; }
.traffic { display:grid; gap:14px; font-size:clamp(14px,3.2cqw,17px); }
.traffic div { display:grid; grid-template-columns:2.5em 1fr 2.6em; gap:8px; align-items:center; }
.traffic span { display:grid; grid-template-columns:repeat(10,1fr); gap:clamp(2px,1cqw,5px); }
.traffic b { background:#d5f5ea; color:#1a6754; border-radius:5px; text-align:center; line-height:32px; }
.traffic .failed { background:#ffe2ce; color:var(--lab-warm); }
label { display:grid; gap:8px; font-size:15px; color:var(--lab-muted); }
</style>
