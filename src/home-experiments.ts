import { parseAgentInteraction } from './agent-interaction.ts';
import { getAgentReferenceDemo } from './agent-reference-demos.ts';
import { getRagDemo, parseRagInteraction } from './rag-interaction.ts';

// 接口没有内容源的 key。为各模块维护稳定的主题索引，不依赖数据库 ID 或目录的返回顺序。
// 主题沿用课节标题的首段，序号仅用于选择该模块里的交互场景。
export const subjects = {
  'engineering-basics': ['运行环境', '列表、字典与函数', 'JSON 与文件', '输入与异常', 'HTTP', 'Git', '测试与配置', '课程清单工具'],
  'llm-basics': [
    '1950', '模仿游戏', '1966', '规则的边界', 'N-gram', '平滑与评测', '2003', '训练与推理',
    'Word2Vec', '一词多义', 'RNN 与 LSTM', '注意力', '自注意力', '位置与掩码', '预训练', '微调与上下文',
    '上下文学习', '规模与温度', '指令微调', '人类反馈', '思维链', '多轮对话', '开放权重', '量化与 LoRA',
    '推理训练', '多花计算与蒸馏', '流畅回答，怎样找到可信证据？', '综合实验',
  ],
  'llm-app-dev': [
    '第一次请求', '连接配置', '任务约定', '资料与示例', '多轮消息', '上下文预算',
    'JSON 输出', '校验与降级', '增量响应', '停止与重试', '连接网页与 Python', '验收与迭代',
  ],
  agents: [
    '1.1 Agent 入门', '1.2 Chatbot、Workflow 与 Agent', '1.3 Prompt 与 System Prompt',
    '2.1 Function Calling / Tool Calling', '2.2 消息结构', '2.3 JSON Schema 与 Structured Outputs',
    '2.4 工具设计', '2.5 多工具编排', '3.1 ReAct', '3.2 Planning', '3.3 Reflection', '3.4 停止条件与预算',
    '4.1 Context Engineering', '4.2 Token 与上下文窗口', '4.3 上下文压缩', '4.4 短期记忆与状态', '4.5 长期记忆',
    '5.1 RAG', '5.2 Embedding 与向量检索', '5.3 Agentic RAG', '6.1 Skill 入门', '6.2 SKILL.md 拆解',
    '6.3 MCP 协议', '6.4 Function Calling、MCP、Skill', '7.1 失败处理与重试', '7.2 Human-in-the-loop',
    '7.3 Guardrails 与权限控制', '7.4 Prompt Injection', '7.5 Sandbox', '7.6 Checkpoint 与恢复',
    '8.1 Tracing', '8.2 Evals', '8.3 Multi-Agent 与 Subagent', '8.4 Agent Harness', '8.5 完整项目',
  ],
  rag: ['检索增强', '分块与元数据', '向量与相似度', '关键词与混合检索', '权限与重排', '引用与拒答', '检索评测', '本地知识问答'],
  mcp: ['Host、Client、Server', '工具、资源、提示模板', '版本与初始化', 'stdio 与远程传输', '发现与调用', '读取资源与提示模板', '连接信任', '运行只读服务'],
  multimodal: ['多模态任务', '文件与编码', '图像理解', '音频理解', '视频采样', '时间戳与对齐', '结构化结果', '多模态任务清单'],
  'app-engineering': ['应用分层', '状态与版本', '评测集', '指标与人工复核', '提示注入与越权', '缓存与重试', '日志与追踪', '质量工作台'],
  deployment: ['进程与环境', '配置与秘密', '镜像与容器', '网络与反向代理', '持久化与备份', '数据库迁移', '健康检查', '发布与回滚'],
};

export type LabCourse = keyof typeof subjects;
export const moduleNames: Record<LabCourse, string> = {
  'engineering-basics': '编程与工程基础', 'llm-basics': '大模型基础', 'llm-app-dev': 'LLM 应用开发',
  agents: 'AI Agent', rag: 'RAG 与知识检索', mcp: 'MCP', multimodal: '多模态 AI',
  'app-engineering': 'AI 工程化', deployment: '部署与基础设施',
};

export function matchSubject(slug: string, title: string) {
  if (!Object.hasOwn(subjects, slug)) return;
  const course = slug as LabCourse;
  const index = subjects[course].indexOf(title.split(/[：:]/, 1)[0]!.trim());
  if (index >= 0) return { course, lesson: index + 1 };
}

// 只允许从课程解析器和本地白名单得到演示地址。
export function fullExperimentPath(markdown?: string | null) {
  const block = markdown?.match(/^~~~(agent|rag)\s+([\s\S]*?)^~~~/m);
  if (!block) return;
  if (block[1] === 'rag') return getRagDemo(parseRagInteraction(block[2]!)?.demoId)?.path;
  const demo = parseAgentInteraction(block[2]!);
  if (demo?.kind === 'intro-demo') return '/demos/agent-intro/index.html';
  if (demo?.kind === 'reference-demo') return getAgentReferenceDemo(demo.demoId)?.path;
}
