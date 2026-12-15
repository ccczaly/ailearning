<script setup lang="ts">
import { computed, ref } from 'vue';

const props=defineProps<{lesson:number}>();
const index=ref(0);
const borrowed=ref(5);
const patched=ref(false);
const checks=[
  ['尚未派送','正在派送','尚未派送'],
  ['未提供送达时间','明天送达','时间未知'],
  ['未获授权','收件人小明','无法提供详情'],
];
const demos: Record<number,{source:string;actions:string[];inputs:string[];outputs:string[];summary:string[]}> = {
  16:{
    source:'已到站，尚未派送',
    actions:['原模型','加提示','微调后'],
    inputs:['直接分类','本轮约定　到站未送记为 A','训练时教过标签 A'],
    outputs:['已到站','A','A'],
    summary:['试试把物流状态换成内部标签。','换个对话后，提示得重新提供。','微调改变参数，学到的映射有机会保留。'],
  },
  17:{
    source:'小李买了梨',
    actions:['无示例','给一个例子','换个例子'],
    inputs:['请提取信息','小王买了桃 → 小王','小王买了桃 → 桃'],
    outputs:['小李，梨','小李','梨'],
    summary:['没说清要人名还是水果。','示例让模型按人名提取。','换了示范，输出变成果名，参数没变。'],
  },
  19:{
    source:'只回答状态。快递已到站。',
    actions:['只学续写','加入指令示范'],
    inputs:['接着写下去','训练示范　货物已寄出 → 已寄出'],
    outputs:['小明走到门口，等着签收。','已到站'],
    summary:['接着写故事，没有遵守格式。','用任务和目标答案配对训练，帮助模型遵循指令。'],
  },
};
const scene=computed(()=>demos[props.lesson]!);
</script>

<template>
  <template v-if="lesson===28">
    <div class="orders">
      <div v-for="([record,wrong,right],i) in checks" :key="i">
        <span>{{ record }}</span><span>{{ patched?right:wrong }}</span><b :class="{ pass:patched }">{{ patched?'✓':'×' }}</b>
      </div>
    </div>
    <div class="lab-options"><button @click="patched=!patched">{{ patched?'切回原版':'改用严格规则复测' }}</button></div>
    <p role="status" class="lab-result">{{ patched?'3 个样本通过，还要换新订单检验。':'3 个回答都越过了资料或权限边界。' }}</p>
  </template>
  <template v-else-if="lesson===21">
    <div class="boxes" aria-hidden="true">
      <div v-for="box in 3" :key="box"><i v-for="item in 4" :key="item" :class="{gone:4*(box-1)+item<=borrowed}" /></div>
    </div>
    <label>借走 {{ borrowed }} 本<input type="range" v-model.number="borrowed" min="0" max="12" aria-label="借走的书本数"></label>
    <p class="lab-prompt">3 × 4 − {{ borrowed }} = <strong>{{ 12-borrowed }} 本</strong></p>
    <p class="lab-result">先算出 3 箱共 12 本，再减去借走的数量。</p>
  </template>
  <template v-else>
    <p class="lab-prompt">{{ scene.source }}</p>
    <div class="lab-options"><button v-for="(label,i) in scene.actions" :key="label" :aria-pressed="index===i" @click="index=i">{{ label }}</button></div>
    <div class="demo" role="status">
      {{ scene.inputs[index] }}
      <span>↓</span>
      <strong>{{ scene.outputs[index] }}</strong>
    </div>
    <p class="lab-result">{{ scene.summary[index] }}</p>
  </template>
</template>

<style scoped>
.demo { display:grid;gap:6px;text-align:center;color:var(--lab-muted);font-size:17px }
.demo strong { font-size:21px;color:var(--lab-accent) }
.orders div { display:grid;grid-template-columns:1fr 1fr 24px;align-items:center;min-height:52px;gap:7px;font-size:16px }
.orders b { color:var(--lab-warm);font-size:21px }
.orders .pass { color:var(--lab-green) }
.boxes { display:flex;gap:6%;justify-content:center;padding:18px 0 }
.boxes div { display:flex;gap:4px;width:26%;align-items:end }
.boxes i { flex:1;height:78px;background:#677ddd;border-radius:5px }
.boxes i:nth-child(even) { height:65px;background:#4fac97 }
.boxes div .gone { background:#eef2f8 }
</style>
