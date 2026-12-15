<script setup lang="ts">
import { ref } from 'vue';

type Trail = {
  question: string;
  steps: [name: string, evidence: string, meaning: string, action?: string][];
};

const trails: Record<number, Trail> = {
  1: {
    question: 'AI 说修好了，购物车真的算对了吗？',
    steps: [
      ['发现问题', '两本书，每本 30 元，结算只收了 30 元', '助手怀疑计算时漏掉了数量。', '让助手查看代码'],
      ['读代码', 'total = price', '找到原因了，程序只用了单价。', '补上数量'],
      ['改代码', 'total = price × quantity', '改动还没有经过验证。', '重新结算两本书'],
      ['跑测试', '30 × 2 = 60 元', '这个例子通过了。工具返回的结果让助手能验证修改。'],
    ],
  },
  4: {
    question: 'AI 说要查课表，程序会自动去查吗？',
    steps: [
      ['回复', '“我去查一下乙课。”', '这只是一句话，程序还没有收到工具请求。', '让 AI 发出请求'],
      ['请求', 'read_course(course="乙")', '模型选好了工具和参数，由程序检查并执行。', '允许读取课表'],
      ['执行', '乙课 · 周二 19:00', '数据已经返回给程序，还要交给模型。', '把结果交给 AI'],
      ['回答', '乙课周二晚七点开课。', '模型这次有了课表作为依据。'],
    ],
  },
  5: {
    question: '工具查到了时间，为什么 AI 还不知道？',
    steps: [
      ['用户', '乙课几点开始？', '跟着这条消息走一遍，看看谁拿到了答案。', '交给模型'],
      ['模型', '请求 07 · 读取乙课', '模型发起了一次带编号的调用。', '让工具读取'],
      ['工具', '结果 07 · 周二 19:00', '程序收到了结果。此时模型还没看到这条消息。', '按编号回传结果'],
      ['模型', '乙课周二 19:00 开始。', '编号把结果对应到正确的请求，模型在新一轮中读到答案。'],
    ],
  },
  9: {
    question: '第一次没查到价格，AI 下一步去哪里？',
    steps: [
      ['搜索', '甲课 1,200 元 · 乙课待查', '助手需要两门课的价格才能比较。', '让它查看乙课介绍'],
      ['观察', '“学费详情见报名页”', '介绍页没写价格，但提供了一个新线索。', '跟着线索查报名页'],
      ['补查', '乙课 · 全期 1,600 元', '两个价格都齐了，助手可以停止检索。', '比较全期费用'],
      ['回答', '甲课少花 400 元', '每一步都依据上一次看到的结果决定接下来做什么。'],
    ],
  },
  16: {
    question: 'AI 说“正在读”，重启后能直接写报告吗？',
    steps: [
      ['发起', '助手：正在读取乙课。', '记录里只有调用请求，还没拿到内容。', '中断并恢复'],
      ['恢复', '乙课 · 未收到结果', '助手不能直接引用资料。读取不改动数据，可以再查。', '重新读取'],
      ['核实', '周二晚班 · 1,600 元', '工具已经返回结果。', '记录这次结果'],
      ['记录', '乙课 · 已读，资料可用', '再次恢复时可以直接用这份记录，避免重复读取。'],
    ],
  },
  21: {
    question: '怎样让 AI 下次照着同一套方法核对？',
    steps: [
      ['比较', '甲课全期 1,200 元 · 乙课首期 800 元', '只比数字会误判。把“核对全期费用”存进指南。', '保存为比价技能'],
      ['保存', '统一班型 → 查全价 → 附来源', '技能保存的是步骤，不是这两门课的价格。', '换两门课试试'],
      ['复用', '丙课全期 900 元 · 丁课首期 500 元', '助手按指南发现丁课缺总价，下一步要补查。', '按指南查价'],
      ['核对', '丙课 900 元 · 丁课 1,000 元', '两门课的报名页都已核对。现在可以比较全价。'],
    ],
  },
  30: {
    question: '保存时突然中断，重启会多出一份报告吗？',
    steps: [
      ['检查点', '资料已读 · 保存请求 08 已发出', '助手已记录进度。保存过程中连接断开。', '恢复任务'],
      ['恢复', '请求 08 · 结果未知', '读过的资料可以复用，但保存是否成功还不确定。', '核对保存记录'],
      ['核对', '找到请求 08 对应的报告', '文件已写入，只是确认消息没有送达。', '更新检查点'],
      ['完成', '报告 1 份 · 额外写入 0 次', '先核对外部状态，避免从头重做。'],
    ],
  },
  31: {
    question: '一周一次，怎么被 AI 写成两次了？',
    steps: [
      ['报告', '“乙课每周上两晚。”', '沿着执行记录倒查，找出数字第一次变化的位置。', '查看写作输入'],
      ['摘要', '乙课 · 周二、周四', '写作时拿到的摘要已经写了两天。', '查看工具原文'],
      ['原文', '周四上课，周二可选答疑。', '错误出在摘要。可选答疑被算作正课。', '按原文修正'],
      ['校正', '周四上课 · 周二可选答疑', '对比每一步的输入和输出，比只看最终回答更容易定位错误。'],
    ],
  },
  35: {
    question: '从一句需求到一份报告，AI 还要做什么？',
    steps: [
      ['委托', '“帮我选一门便宜的晚课。”', '比较两门课的晚班总价，保留报名页出处。', '让助手查资料'],
      ['查价', '甲课 1,200 元 · 乙课 800 元起', '“起”可能是首期价，需要补查全价。', '核对乙课全价'],
      ['核对', '乙课 · 两期，每期 800 元', '费用已统一为全期价格。', '生成对比报告'],
      ['预览', '甲课便宜 400 元 · 附两份报名页', '两门课均为晚班，结论有据可查。是否保存副本？', '确认另存为新文件'],
      ['交付', '晚课对比.md · 已保存副本', '已核对新文件，原文件没有改动。'],
    ],
  },
};

const props = defineProps<{ lesson: number }>();
const trail = trails[props.lesson]!;
const cursor = ref(0);
</script>

<template>
  <div class="lab-scene">
    <h2>{{ trail.question }}</h2>
    <div class="trail" role="group" aria-label="回看已完成的步骤">
      <button v-for="([name], i) in trail.steps" :key="i" type="button"
        :aria-current="i === cursor ? 'step' : undefined" :disabled="i > cursor" @click="cursor = i">
        <span>{{ cursor > i ? '✓' : i + 1 }}</span>{{ name }}
      </button>
    </div>
    <div class="lab-prompt" aria-live="polite">{{ trail.steps[cursor]![1] }}</div>
    <button type="button" class="lab-action" @click="cursor = (cursor + 1) % trail.steps.length">
      {{ trail.steps[cursor]![3] ?? '再走一遍' }} →
    </button>
    <p class="lab-result" role="status">{{ trail.steps[cursor]![2] }}</p>
  </div>
</template>

<style scoped>
.trail { display:flex; justify-content:space-around; padding-top:12px; }
.trail button { position:relative; flex:1; display:grid; justify-items:center; gap:8px; color:var(--lab-green); padding:0; font-size:clamp(14px,3.4cqw,17px); }
.trail button:disabled { color:var(--lab-muted); cursor:default; }
.trail button[aria-current] { color:var(--lab-accent); font-weight:600; }
.trail button + button::before { content:""; position:absolute; top:16px; right:calc(50% + 21px); width:calc(100% - 42px); height:2px; background:currentColor; opacity:.35; }
.trail span { display:grid; place-items:center; width:34px; height:34px; background:#e7f7f1; border-radius:50%; font-size:17px; }
.trail button:disabled span { background:#f1f4fa; }
.trail button[aria-current] span { color:white; background:var(--lab-accent); }
.lab-prompt { min-height:72px; text-align:center; display:grid; place-items:center; overflow-wrap:anywhere; }
.lab-action { align-self:center; }
</style>
