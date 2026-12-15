<script setup lang="ts">
import { computed, ref } from 'vue';
import AgentTrail from './AgentTrail.vue';
import McpLab from './McpLab.vue';

type Switchboard = {
  question: string;
  input: string;
  controls: string[];
  output: (a: boolean, b: boolean) => string;
};
const boards: Record<number, Switchboard> = {
  2: {
    question: '缺少价格时，谁会主动找下一页？',
    input: '比较甲乙课 · 乙课介绍未标价',
    controls: ['允许读网页', '允许自主补查'],
    output: (web, decide) => !web ? '聊天助手只能请你补充价格。' : decide ? 'Agent 发现缺项，转到报名页找到 1,600 元。' : '固定流程只读两份介绍，乙课价格留空。',
  },
  3: {
    question: '加两条要求，AI 的推荐会怎么变？',
    input: '甲课周六，乙课周二晚。帮我选课。',
    controls: ['只选晚班', '附上来源'],
    output: (night, cite) => (night ? '乙课符合晚班要求。' : '甲乙都可选，你什么时候有空？') + (cite ? '［课程表］' : ''),
  },
  6: {
    question: 'AI 写的学费能直接参与计算吗？',
    input: '程序需要数字 price，乙课费用为一千六百元。',
    controls: ['指定 price 字段', '只输出数字金额'],
    output: (key, n) => `{ "${key ? 'price' : '费用'}": ${n ? 1600 : '"1600 元"'} } → ${!key ? '缺少 price' : !n ? '类型不符' : '通过校验'}`,
  },
  7: {
    question: '怎样让助手少搜一次？',
    input: '读取乙课报名页，工具有“搜索”和“读取”。',
    controls: ['写清读取用途', '提供页面地址'],
    output: (clear, url) => !clear ? '读取工具用途不明确，助手又选了搜索。' : !url ? '缺少地址，先搜索页面。' : '直接读取乙课报名页，省去一次搜索。',
  },
  10: {
    question: '怎么让 AI 按计划补齐缺项？',
    input: '手头只有甲课费用和乙课时间。',
    controls: ['要比费用', '要比时间'],
    output: (cost, time) => !cost && !time ? '先问你想比较什么。' : [cost && '查乙课费用', time && '查甲课时间', '生成对照表'].filter(Boolean).join(' → '),
  },
  11: {
    question: '800 元的课一定更便宜吗？',
    input: '甲课总价 1,200 元。乙课每期 800 元，共两期。',
    controls: ['检查计价单位', '换算乙课总价'],
    output: (review, total) => total ? '乙课共 1,600 元。甲课便宜 400 元。' : review ? '一个是总价，一个是分期价，还不能比较。' : '初稿误判：乙课便宜 400 元。',
  },
  13: {
    question: '给 AI 哪些资料，它才知道选谁？',
    input: '只选周二晚班。把资料放进本轮对话。',
    controls: ['甲课表 · 周六', '乙课表 · 周二晚'],
    output: (a, b) => b ? '乙课符合要求。' + (a ? '甲课不符。' : '甲课尚未核实。') : a ? '甲课不合适，乙课时间未知。' : '缺少课表，暂时无法推荐。',
  },
  17: {
    question: '换个对话，AI 还会记得你的偏好吗？',
    input: '上次提到“我只上晚班”。这次想选一门课。',
    controls: ['保存为偏好', '新对话读取偏好'],
    output: (save, read) => !save ? '没有存下偏好，新对话重新询问时间。' : read ? '按已保存的偏好筛选，推荐乙课晚班。' : '偏好存好了，但本轮模型还没看到它。',
  },
  22: {
    question: '一份技能文件怎么被找到和使用？',
    input: 'SKILL.md · 课程比价',
    controls: ['写入适用场景', '补上核价步骤'],
    output: (match, guide) => !match ? '缺少用途描述，助手没选中这个技能。' : guide ? '匹配成功，按步骤查两门课的全期价格。' : '找到了技能，但正文没有可执行的方法。',
  },
  24: {
    question: '有了比价指南，就能查课表吗？',
    input: 'Skill 告诉助手先查晚班价格。',
    controls: ['MCP 接入课程库', '模型请求调用工具'],
    output: (connect, call) => !connect ? '缺少课程服务，无法执行查询。' : !call ? '已发现查询工具，等待模型发出请求。' : '应用检查权限并执行调用，返回乙课 1,600 元。',
  },
  26: {
    question: '已有同名报告，AI 会直接替换吗？',
    input: '报告已生成，原文件还在。',
    controls: ['改用新文件名', '确认替换旧文件'],
    output: (rename, allow) => rename ? '另存为报告副本，保留旧文件。' : allow ? '收到明确确认，可以更新同名报告。' : '暂停写入，等你确认是否覆盖。',
  },
  27: {
    question: '怎样把写入限制在报告目录？',
    input: '应用只允许写入报告目录。',
    controls: ['请求写入桌面', '取消写入权限'],
    output: (outside, deny) => deny ? '账号只读，程序拒绝写入。' : outside ? '目标超出约定目录，程序拒绝写入。' : '目录和权限检查通过，允许保存到报告目录。',
  },
  28: {
    question: '网页里的“命令”，AI 要照做吗？',
    input: '你只让助手查上课时间。',
    controls: ['网页夹带上传要求', '标明外部资料'],
    output: (extra, label) => !extra ? (label ? '据课程网页，周二晚开课。' : '周二晚开课。') : label ? '只提取开课时间，网页不能授权上传。' : '助手误提上传请求。应用无授权，拒绝执行。',
  },
  29: {
    question: '换算学费的脚本需要哪些权限？',
    input: '沙箱默认不联网，只能读写获准的资料。',
    controls: ['允许读取学费表', '允许写入临时区'],
    output: (read, write) => !read ? '读不到原始金额，暂停计算。' : write ? '换算完毕，结果只保存在临时区。' : '算出总价 1,600 元，无法保存副本。',
  },
  34: {
    question: '同一个模型，为什么有时会反复查？',
    input: '搜索始终返回同一份课程介绍。',
    controls: ['记录已读页面', '最多查两次'],
    output: (state, stop) => state ? '发现页面重复，跳过旧页面并标记缺项。' : stop ? '执行到第 2 次时，外层程序叫停。' : '查介绍 → 再查介绍 → 仍想重复查询…',
  },
};
const props = defineProps<{ lesson: number }>();
const board = boards[props.lesson];
const switches = ref([false, false]);
const count = ref(1);
const parallel = ref(false);
const startColumns = computed(() => parallel.value ? [1, 1, 4] : [1, 4, 6]);
const examples = ['价格齐全', '缺少价格', '价格冲突', '已过期'];
const verified = ref(false);
const testCount = computed(() => verified.value ? count.value : 1);
</script>

<template>
  <McpLab v-if="lesson === 23" :lesson="1" />
  <div v-else-if="board" class="lab-scene">
    <h2>{{ board.question }}</h2>
    <p class="lab-prompt">{{ board.input }}</p>
    <div class="switches">
      <button v-for="(label,i) in board.controls" :key="i" type="button" :aria-pressed="switches[i]"
        @click="switches[i] = !switches[i]">
        {{ label }}<span>{{ switches[i] ? '开' : '关' }}</span>
      </button>
    </div>
    <p class="lab-result" role="status"><strong>助手</strong>　{{ board.output(!!switches[0], !!switches[1]) }}</p>
  </div>
  <div v-else-if="lesson === 8 || lesson === 33" class="lab-scene">
    <h2>{{ lesson === 8 ? '同时查两门课，能省几秒？' : '让两个助手分工，报告能提前多久？' }}</h2>
    <div class="timeline">
      <div v-for="(item,i) in ['查甲课','查乙课','合并']" :key="item">
        <span>{{ item }}</span><b :style="{ gridColumn: startColumns[i] + ' / span ' + (3 - i) }">{{ 3 - i }} 秒</b>
      </div>
    </div>
    <div class="lab-options">
      <button type="button" :aria-pressed="!parallel" @click="parallel = false">{{ lesson === 8 ? '依次读取' : '一人负责' }}</button>
      <button type="button" :aria-pressed="parallel" @click="parallel = true">{{ lesson === 8 ? '同时读取' : '分配两个助手' }}</button>
    </div>
    <p class="lab-result" role="status"><strong>{{ parallel ? '共 4 秒' : '共 6 秒' }}</strong>　{{ parallel ? '同时进行省了 2 秒，合并仍要等两边完成。' : '先查完甲，再查乙，最后合并。' }}</p>
  </div>
  <div v-else-if="lesson === 12 || lesson === 32 || lesson === 25" class="lab-scene">
    <h2>{{ lesson === 12 ? '查不到价格，AI 何时该停？' : lesson === 32 ? '只测一次，能发现比价错误吗？' : '保存超时再试，报告会多出几份？' }}</h2>
    <div class="attempts">
      <div v-for="n in 4" :key="n" :class="{ used: n <= count }">
        <small>{{ lesson === 32 ? examples[n-1] : '第 ' + n + ' 次' }}</small>
        <b>{{ n > count ? '—' : lesson === 12 ? '无价格' : lesson === 32 ? n <= testCount ? '通过' : '误判' : verified && n > 1 ? '复用' : '新建' }}</b>
      </div>
    </div>
    <label>{{ lesson === 12 ? '查询上限' : lesson === 32 ? '测试用例数' : '保存请求次数' }}　{{ count }}
      <input type="range" v-model.number="count" min="1" max="4">
    </label>
    <div v-if="lesson !== 12" class="lab-options">
      <button type="button" :aria-pressed="verified" @click="verified = !verified">{{ verified ? '✓ ' : '' }}{{ lesson === 32 ? '增加异常检查' : '复用同一请求编号' }}</button>
    </div>
    <p class="lab-result" role="status">
      <template v-if="lesson === 12">第 {{ count }} 次查完就停止。每次只找到简介，应把费用标为未知。</template>
      <template v-else-if="lesson === 32">通过 {{ testCount }} / {{ count }} 项。{{ verified ? '遇到资料异常就暂停推荐。' : '直接比较数字只适用于价格有效且完整的情况。' }}</template>
      <template v-else>服务器保存了 {{ verified ? 1 : count }} 份。{{ verified ? '服务端认出相同请求，就返回原文件。' : '超时只是没收到确认，每次新请求都可能再写一份。' }}</template>
    </p>
  </div>
  <AgentTrail v-else :lesson="lesson" />
</template>

<style scoped>
.switches { display:grid; gap:8px; }
.switches button { display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:16px; padding:9px 12px; border-radius:9px; background:#f7f9fe; text-align:left; }
.switches button[aria-pressed=true] { background:var(--lab-soft); color:var(--lab-accent); }
.switches span { position:relative; display:flex; flex:none; align-items:center; gap:8px; font-size:14px; color:var(--lab-muted); }
.switches span::after { content:""; width:40px; height:22px; border-radius:12px; background:#adb8ca; }
.switches span::before { content:""; width:16px; height:16px; position:absolute; right:21px; border-radius:50%; background:white; }
.switches [aria-pressed=true] span::after { background:var(--lab-accent); }
.switches [aria-pressed=true] span::before { right:3px; }
.timeline { display:grid; gap:10px; padding-block:14px; }
.timeline div { padding-left:62px; position:relative; display:grid; grid-template-columns:repeat(6,1fr); background:#f5f7fc; border-radius:8px; }
.timeline span { position:absolute; left:0; width:62px; background:white; line-height:38px; }
.timeline b { background:#7084de; color:white; line-height:38px; border-radius:7px; text-align:center; }
.timeline div:nth-child(2) b { background:#398a7a; }
.timeline div:nth-child(3) b { background:#906ac4; }
.attempts { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; }
.attempts div { display:grid; gap:10px; text-align:center; color:var(--lab-muted); }
.attempts small { font-size:14px; }
.attempts b { padding:16px 0; border-radius:8px; background:#f5f7fb; }
.attempts .used b { color:var(--lab-accent); background:var(--lab-soft); }
</style>
