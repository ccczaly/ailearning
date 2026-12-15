<script setup lang="ts">
import { computed, ref } from 'vue';

type Experiment = {
  question: string;
  task: string;
  exchanges: [action: string, request: string, reply: string, note: string][];
  sequential?: boolean;
};

const experiments: Record<number, Experiment> = {
  1: {
    question: '助手怎么连上两个资料库？',
    task: '学习应用为每个服务分配一个连接。',
    exchanges: [
      ['断开全部', '没有连接', '无可用资料', '应用决定连接哪些服务。'],
      ['连接课程库', '客户端 A', '课程库', 'A 只联系课程库，还看不到笔记。'],
      ['再接笔记库', '客户端 A、B', '课程和笔记', '两条连接分别管理，两边不会自动共享资料。'],
    ],
  },
  2: {
    question: '查课、读资料和出题走同一条路吗？',
    task: '给助手换个任务，观察它用的方法。',
    exchanges: [
      ['查摘要', 'tools/call', 'RAG · 8 节', '工具执行一次查询。'],
      ['读简介', 'resources/read', '先找依据，再回答', '资源按地址提供已有内容。'],
      ['拿出题模板', 'prompts/get', '请围绕 RAG 提问', '模板提供消息，应用决定是否采用。'],
    ],
  },
  3: {
    question: '刚连上服务，就能查课吗？',
    task: 'MCP 2025-11-25 · 初始化演练',
    sequential: true,
    exchanges: [
      ['开始协商', '尚未协商', '等待初始化', '这个版本中先协商协议和能力。'],
      ['通知就绪', 'initialize', '版本匹配', '服务端声明支持工具，客户端还要发出就绪通知。'],
      ['发现工具', 'notifications/initialized', '已就绪', '这是通知，没有请求编号，也无需回复。'],
      ['重新连接', 'tools/list', 'course_summary', '这时才能正常发现可用工具。'],
    ],
  },
  4: {
    question: '同一条查询，换条通道会怎样？',
    task: '发送 tools/list 获取工具列表。',
    exchanges: [
      ['本机进程', 'stdio', '收到 JSON', '客户端写入标准输入，子进程通过标准输出返回消息。'],
      ['混入日志', 'stdio', '解析出错', '普通日志混进了标准输出。把它移到标准错误流。'],
      ['远程服务', 'HTTP', '等待身份验证', '本例的远程服务需要验证身份，不能直接沿用本机连接。'],
    ],
  },
  5: {
    question: '查不到课，是工具错了还是参数错了？',
    task: '调用 course_summary，试着改动请求。',
    exchanges: [
      ['查看工具', 'tools/list', '需要 code', '先看输入约定，工具要求提供课程代码。'],
      ['去掉参数', '{}', '参数错误', '缺少必填项，请求无法通过校验。'],
      ['查未知课程', 'code = abc', '课程不存在', '参数有值，但本例的工具不提供这门课。'],
      ['查 RAG', 'code = rag', '知识检索 · 8 节', '课程代码可用，服务返回课程摘要。'],
    ],
  },
  6: {
    question: '拿到一个地址，想读什么都可以吗？',
    task: '服务只公开课程简介和复习模板。',
    exchanges: [
      ['读取简介', 'resources/read', '返回简介', 'course://rag/introduction 是获准的资源地址。'],
      ['读取私有笔记', 'resources/read', '拒绝访问', '服务未开放这个地址，猜出地址也不能读取。'],
      ['获取模板', 'prompts/get', '请解释 RAG', '模板带入了主题。应用可以先检查内容，再交给模型。'],
    ],
  },
  7: {
    question: '授权查课程，也会开放个人文件吗？',
    task: '应用只允许查询课程摘要。',
    exchanges: [
      ['查课程', '课程摘要', '读取成功', '该工具和请求都在授权范围内。'],
      ['读个人文件', '个人文件', '未获授权', '本次授权只覆盖课程，其他能力需要独立授权。'],
      ['撤销后查课', '课程摘要', '拒绝访问', '连接还在，每次调用仍要重新检查权限。'],
    ],
  },
  8: {
    question: '一次只读查询，服务何时才算退出？',
    task: 'MCP 2025-11-25 · 本机只读服务',
    sequential: true,
    exchanges: [
      ['启动并初始化', '未启动', '等待连接', '学习应用准备启动课程子进程。'],
      ['发现工具', '完成握手', '服务就绪', '初始化和就绪通知已发送，进程正在运行。'],
      ['查询课程', 'tools/list', 'course_summary', '知道了工具名称和参数，可以请求课程摘要。'],
      ['关闭输入', 'tools/call', 'RAG · 8 节', '已收到结果，进程仍然在等待下一条消息。'],
      ['重新演练', '输入结束', '进程退出', '服务读到输入结束信号，释放连接并退出。'],
    ],
  },
};
const props = defineProps<{ lesson: number }>();
const demo = experiments[props.lesson]!;
const index = ref(0);
const exchange = computed(() => demo.exchanges[index.value]!);
</script>

<template>
  <div class="lab-scene">
    <h2>{{ demo.question }}</h2>
    <p class="lab-note">{{ demo.task }}</p>
    <div class="exchange" aria-live="polite">
      <div class="station"><strong>学习应用</strong><small>Host</small></div>
      <div class="bridge" :class="{ offline: lesson === 1 && !index }">
        <span>{{ exchange[1] }}</span>
        <div class="wire" aria-hidden="true"></div>
        <b>{{ exchange[2] }}</b>
      </div>
      <div class="station service"><strong>资料服务</strong><small>Server</small></div>
    </div>
    <div v-if="demo.sequential" class="controls">
      <span class="lab-note">{{ index + 1 }} / {{ demo.exchanges.length }}</span>
      <button class="lab-action" type="button" @click="index = (index + 1) % demo.exchanges.length">{{ exchange[0] }} →</button>
    </div>
    <div v-else class="lab-options">
      <button v-for="([action], i) in demo.exchanges" :key="action" type="button" :aria-pressed="index === i" @click="index = i">{{ action }}</button>
    </div>
    <p class="lab-result" role="status">{{ exchange[3] }}</p>
  </div>
</template>

<style scoped>
.exchange { display:grid; grid-template-columns:auto minmax(0,1fr) auto; align-items:center; text-align:center; min-height:106px; gap:7px; }
.station { display:grid; align-content:center; gap:3px; width:clamp(68px,20cqw,106px); height:78px; border-radius:12px; color:var(--lab-accent); background:var(--lab-soft); font-size:clamp(14px,3.6cqw,18px); }
.station small { font:14px Consolas,monospace; }
.service { color:var(--lab-green); background:#e8f8f3; }
.bridge { display:grid; gap:10px; font-size:clamp(14px,3.1cqw,16px); overflow-wrap:anywhere; }
.bridge span { color:var(--lab-accent); }
.wire { align-self:center; width:96%; height:2px; background:#9daeea; position:relative; }
.wire::after { content:""; position:absolute; right:0; top:-4px; width:8px; height:8px; border:solid #9daeea; border-width:2px 2px 0 0; transform:rotate(45deg); }
.offline .wire { background:none; border-top:2px dashed #c6cfe2; }
.offline .wire::after { display:none; }
.controls { display:flex; justify-content:center; align-items:center; gap:14px; }
</style>
