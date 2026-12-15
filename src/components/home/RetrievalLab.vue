<script setup lang="ts">
import { computed, ref } from 'vue';
import { cosine, documents, evidenceAnswer, retrievalMetrics, retrieve } from '../../rag-interaction';

const props = defineProps<{ lesson: number }>();
const angle = ref(26);
const subjects = [
  { name: '怎么过关', angle: 15, ink: '#5974dd', answer: '复习测验规则' },
  { name: '怎么记录', angle: 48, ink: '#27a58d', answer: '查看学习进度' },
  { name: '怎样安装', angle: 78, ink: '#a07ad3', answer: '打开安装说明' },
];
function vector(degrees: number) {
  const a = degrees * Math.PI / 180;
  return [Math.cos(a), Math.sin(a)];
}
function point(degrees: number, radius: number) {
  const [x, y] = vector(degrees);
  return { x: 39 + radius * x!, y: 208 - radius * y! };
}
const tip = computed(() => point(angle.value, 176));
const closest = computed(() => subjects.map(s => ({ ...s, score: cosine(vector(s.angle), vector(angle.value))! }))
  .sort((a,b) => b.score - a.score)[0]!);

const method = ref<'keyword' | 'semantic' | 'hybrid'>('keyword');
const modes = { keyword: '关键词', semantic: '语义', hybrid: '混合' };
const top = ref(1);
const staff = ref(true);
const ranked = computed(() => retrieve(props.lesson === 7 ? 'keyword' : method.value, props.lesson === 5 && staff.value, 3));
const metrics = computed(() => retrievalMetrics(ranked.value.slice(0, top.value).map(d => d.id), ['guide-2']));
const selected = ref(-1);
const unknown = ref(false);
const phase = ref(0);
const evidence = computed(() => documents[selected.value]);
const headings: Record<number, string> = {
  1: '给 AI 哪份资料，它才能答对？', 4: '搜索第一名，真的能回答吗？',
  5: 'AI 能拿内部草案回答学员吗？', 6: '找不到出处，AI 该不该回答？',
  7: '多找一份资料，答案就更准吗？', 8: '能让 AI 的答案带上出处吗？', 9: '第一次没查到，AI 还能做什么？',
};
const stepLabels = computed(() => props.lesson === 9
  ? ['查找「成绩」', '改查「通过规则」', '核对后作答'] : ['检索资料', '核对证据', '生成回答']);
</script>

<template>
  <div v-if="lesson === 3" class="lab-scene">
    <h2>AI 会把你的问题和哪份资料配对？</h2>
    <svg class="space" viewBox="0 0 335 235" role="img" :aria-label="'查询与「' + closest.name + '」的方向最接近'">
      <path d="M39 20V208H320" fill="none" stroke="#d5deef" stroke-width="1.5" />
      <g v-for="s in subjects" :key="s.name" :style="{color:s.ink}">
        <line x1="39" y1="208" :x2="point(s.angle, 164).x" :y2="point(s.angle, 164).y"
          stroke="currentColor" :stroke-width="closest.name === s.name ? 3 : 1.5" opacity=".6" />
        <g :transform="'translate(' + point(s.angle, 164).x + ' ' + point(s.angle, 164).y + ')'">
          <circle v-for="i in 17" :key="i" :cx="Math.cos(i * 2.4) * i * 1.6" :cy="Math.sin(i * 2.4) * i * 1.6"
            r="2.5" fill="currentColor" opacity=".32"/>
          <circle r="6" fill="currentColor"/><text x="25" y="5" fill="#253950">{{ s.name }}</text>
        </g>
      </g>
      <line x1="39" y1="208" :x2="tip.x" :y2="tip.y" stroke="#253950" stroke-width="2" stroke-dasharray="5 4"/>
      <circle :cx="tip.x" :cy="tip.y" r="5" fill="#253950"/>
      <text x="8" y="227" fill="#40516f">查询</text>
    </svg>
    <label>转动查询方向　{{ angle }}°<input v-model.number="angle" type="range" min="5" max="86"></label>
    <p class="lab-result" role="status">AI 建议你<strong>{{ closest.answer }}</strong>，余弦相似度 {{ closest.score.toFixed(2) }}。</p>
  </div>
  <div v-else class="lab-scene">
    <h2>{{ headings[lesson] }}</h2>
    <p class="lab-prompt">{{ unknown ? '最多能补考几次？' : '测验答对几题就能通过？' }}</p>
    <template v-if="lesson === 1 || lesson === 6">
      <div class="lab-options">
        <button v-for="i in [1, 0, 3]" :key="i" :aria-pressed="selected === i" @click="selected = i">{{ documents[i]!.title }}</button>
      </div>
      <div class="evidence">{{ evidence?.text ?? '选一份资料给 AI 阅读' }}</div>
      <button v-if="lesson === 6" class="lab-action" @click="unknown = !unknown">{{ unknown ? '改问通过条件' : '追问补考次数' }}</button>
      <p class="lab-result" role="status"><strong>AI　</strong>{{ selected < 0 ? '我还没有可引用的依据。' : evidenceAnswer([evidence!.id], unknown) }}</p>
    </template>
    <template v-else-if="[4, 5, 7].includes(lesson)">
      <div class="ranking">
        <TransitionGroup name="rank">
          <div v-for="(doc, index) in ranked" :key="doc.id" :class="{ dim: lesson === 7 && index >= top }">
            <span>{{ doc.title }}</span>
            <i><b :style="{width: doc.score * 100 + '%'}" :class="{ rule: doc.id === 'guide-2', draft: doc.access === 'staff' }"></b></i>
            <span>{{ doc.score.toFixed(2) }}</span>
          </div>
        </TransitionGroup>
      </div>
      <div v-if="lesson === 4" class="lab-options">
        <button v-for="(name, key) in modes" :key="key" :aria-pressed="method === key" @click="method = key">{{ name }}</button>
      </div>
      <div v-else-if="lesson === 5" class="lab-options">
        <button :aria-pressed="staff" @click="staff = true">内部成员</button>
        <button :aria-pressed="!staff" @click="staff = false">学员</button>
      </div>
      <label v-else>取前 {{ top }} 份资料<input type="range" min="1" max="3" v-model.number="top"></label>
      <p v-if="lesson === 4" class="lab-result" role="status"><strong>AI 仅读第一份　</strong>{{ ranked[0]?.id === 'guide-2' ? '找到规则，答对两题即可。' : '只看到进度记录，无法确认。' }}</p>
      <p v-else-if="lesson === 5" class="lab-result" role="status">{{ staff ? '内部可见的草案排在首位，但还没生效。' : '已先过滤内部草案，学员看不到它。' }}<strong> AI 依据现行规则回答两题。</strong></p>
      <p v-else class="lab-result" role="status"><strong>{{ metrics.hits.length ? 'AI 找到了通过规则' : 'AI 漏掉了通过规则' }}</strong>，{{ top }} 份中有 {{ metrics.noise.length }} 份无关。精确率 {{ Math.round(metrics.precision * 100) }}%。</p>
    </template>
    <template v-else>
      <div class="phases"><span v-for="(name,i) in stepLabels" :key="name" :class="{ done: i < phase }">{{ name }}</span></div>
      <div class="evidence" role="status">{{ phase === 0 ? '还没有检索结果' : phase === 1 ? (lesson === 9 ? '只查到学习进度，没有通过条件。' : '找到两份资料：《学习进度》《测验规则》。') : '《测验规则》第 3 节 · 测验共三题，答对两题即可通过。' }}</div>
      <button v-if="phase < 3" class="lab-action" @click="phase++">{{ stepLabels[phase] }} →</button>
      <p v-else role="status" class="lab-result"><strong>AI　</strong>答对两题就能通过。依据《测验规则》第 3 节。</p>
    </template>
  </div>
</template>

<style scoped>
.space { width: min(100%, 410px); max-height: 248px; margin: auto; font-size: 15px; }
.evidence { padding: 18px; background: #f2f8f6; color: #246653; border-radius: 12px; line-height: 1.9; min-height: 96px; }
.ranking { display:grid; gap:20px; margin-block: 8px; font-size:clamp(14px,3.2cqw,17px); }
.ranking div { display:grid; grid-template-columns: 7em 1fr 3em; align-items:center; gap:12px; }
.ranking i, .ranking b { display:block; height:15px; background:#eef1f7; border-radius:6px; }
.ranking b { background:#94a7d6; transition:width .3s; }
.ranking .rule { background:#55b79e; }
.ranking .draft { background:#e8a568; }
.dim { opacity:.45; }
.rank-move { transition:transform .3s; }
.phases { display:flex; align-items:center; justify-content:space-between; gap:8px; color:var(--lab-muted); font-size:clamp(14px,3.4cqw,17px); }
.phases span { flex:1; text-align:center; }
.phases span::before { display:block; content:''; height:6px; border-radius:8px; background:#e7edf8; margin-bottom:10px; }
.phases .done::before { background:#56b69b; }
</style>
