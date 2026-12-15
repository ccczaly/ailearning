<script setup lang="ts">
import { computed, ref } from 'vue';
const props = defineProps<{lesson:number}>();
const mode = ref(0);
const step = ref(0);
const fruits = ['苹果','香蕉','梨','手机','电脑'];
const animals = ['猫','狗','鱼','铅笔','书包'];
const coords = computed(() => [[mode.value && props.lesson===10 ? 68:28,43],[17,67],[36,78],[83,32],[73,70]]);
const tokens = computed(() => {
  switch(props.lesson){
    case 9:return ['孩子','正在','阅读','图书'];
    case 11:return ['暗号','蓝色','我','买了','奶茶'];
    case 12:return ['包裹','昨天','到站'];
    case 13:return ['昨天','到站','尚未','派送'];
    default:return ['小狗','叼着','飞盘','跑来'];
  }
});
const scores = computed(() => props.lesson===12 ? [[8,84,8],[10,5,85],[90,6,4]][mode.value]! : [[80,8,5,7],[5,10,78,7]][mode.value]!);
const links = computed(() => props.lesson===9 ? (mode.value ? [2] : [1,3]) : tokens.value.map((_,i)=>i).filter(i=>{
  if(props.lesson===11 || props.lesson===14)return i<=step.value;
  return i!==2 && (i<2 || mode.value===1);
}));
</script>
<template>
  <template v-if="lesson===7 || lesson===10">
    <div class="map">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line v-for="i in (lesson===7 ? [mode?1:2] : mode?[3,4]:[1,2])" :key="i" :x1="coords[0]![0]" :y1="coords[0]![1]" :x2="coords[i]![0]" :y2="coords[i]![1]" />
      </svg>
      <span v-for="(word,i) in (lesson===7?animals:fruits)" :key="word" :style="{left:coords[i]![0]+'%',top:coords[i]![1]+'%'}">{{ word }}</span>
    </div>
    <div class="lab-options">
      <button v-for="(item,i) in (lesson===7?['猫与鱼','猫与狗']:['苹果很甜','苹果发布新手机'])" :key="item" :aria-pressed="mode===i" @click="mode=i">{{ item }}</button>
    </div>
    <p class="lab-result" role="status">{{ lesson===7 ? '在这张示意图中，猫和狗用法更接近，能共享“爱吃鱼”的经验。' : '结合句子，“苹果”靠近了'+(mode?'电子产品':'水果')+'。静态词向量则不会移动。' }}</p>
  </template>
  <template v-else-if="lesson===12 || lesson===13">
    <div class="lab-options">
      <button v-for="(t,i) in (lesson===12?['yesterday','arrived','parcel']:['到站','派送'])" :key="t" :aria-pressed="mode===i" @click="mode=i">{{ t }}</button>
    </div>
    <div class="attention">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path v-for="(score,i) in scores" :key="i" :d="'M50 0 Q50 44 '+(i+.5)*100/scores.length+' 96'" :stroke-width="score/12" />
      </svg>
      <span v-for="(t,i) in tokens" :key="t" :class="{key:scores[i]!>50}">{{ t }}<br>{{ scores[i] }}%</span>
    </div>
    <p class="lab-result" role="status">切换上方的词，观察注意力权重。此时“{{ tokens[scores.indexOf(Math.max(...scores))] }}”最高。</p>
  </template>
  <template v-else>
    <div class="tokens">
      <span v-for="(t,i) in tokens" :key="t" :class="{key:links.includes(i)}">{{ (lesson===9 || links.includes(i)) ? t : '？' }}</span>
    </div>
    <template v-if="lesson===11 || lesson===14">
      <p v-if="lesson===11" class="lab-prompt">记忆格　{{ step ? '蓝色' : '空' }}</p>
      <div class="lab-options"><button @click="step=(step+1)%tokens.length">{{ step===tokens.length-1 ? '重新开始' : lesson===11?'读下一个词':'生成下一个词' }}</button></div>
      <p class="lab-result">{{ lesson===11?'读到“蓝色”后，记忆门把它留下，跳过无关信息。':'每次只用已出现的内容。后面的词被因果掩码挡住了。' }}</p>
    </template>
    <template v-else>
      <div class="lab-options">
        <button v-for="(item,i) in (lesson===9?['CBOW','Skip-gram']:['GPT','BERT'])" :key="item" :aria-pressed="mode===i" @click="mode=i">{{ item }}</button>
      </div>
      <p class="lab-result" role="status">{{ lesson===9 ? mode?'用“阅读”预测相邻的“正在”和“图书”。':'用两边的“正在”和“图书”预测中心词“阅读”。' : mode?'用前后的词补出中间的“飞盘”。':'仅凭前文，预测下一个词。' }}</p>
    </template>
  </template>
</template>
<style scoped>
.map,.attention { position:relative;height:170px }
.map svg,.attention svg { position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#a3b4f2 }
.map line { stroke-width:1;stroke-dasharray:2 2 }
.map span { position:absolute;transform:translate(-50%,-50%);font-size:16px;white-space:nowrap;color:#3d6384 }
.map span::before { content:'';display:block;margin:0 auto -1px;width:12px;height:12px;background:#54b79e;border-radius:50% }
.map span:nth-last-child(-n+2)::before { background:#aa86db }
.map span:first-of-type::before { width:19px;height:19px;background:#6076df }
.attention,.tokens { display:flex;justify-content:center;align-items:end;gap:3px }
.attention svg { height:98px }
.attention span,.tokens span { flex:1;text-align:center;background:#f5f7fc;padding:5px 0;border-radius:9px;font-size:clamp(15px,3.5cqw,18px) }
.tokens { min-height:104px;align-items:center }
.tokens span { padding:16px 0 }
span.key { background:var(--lab-soft);color:var(--lab-accent);font-weight:600 }
</style>
