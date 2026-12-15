<script setup lang="ts">
import { computed, ref } from 'vue';
const props = defineProps<{ lesson: number }>();
const temperature = ref(1);
const n = ref(0);
const added = ref(false);
const tools = ref(['权重']);
const tries = ref(1);
const files = ['权重','模型配置','分词器','聊天模板'];
const result = ref('');
const weights = computed(() => {
  switch (props.lesson) {
    case 6: return [4,2,0].map(x => x + Number(added.value));
    case 8: return [1+n.value,5,4];
    case 25: return [3,1+n.value,3];
    default: return [6,3,1].map(x => x ** (1/temperature.value));
  }
});
const words = computed(() => {
  switch (props.lesson) {
    case 6: return ['阅读','运动','编程'];
    case 8: return ['鱼','草','米'];
    case 25: return ['8 本','7 本','6 本'];
    default: return ['咖啡','茶','牛奶'];
  }
});
const probs = computed(() => weights.value.map(w => w/weights.value.reduce((a,b)=>a+b,0)));
function sample() {
  let r = Math.random();
  const i = probs.value.findIndex(p => (r -= p) <= 0);
  result.value = words.value[i]!;
}
</script>
<template>
  <template v-if="lesson === 23">
    <p class="lab-prompt">给本地聊天助手配齐文件</p>
    <div class="files">
      <label v-for="file in files" :key="file"><input v-model="tools" type="checkbox" :value="file">{{ file }}</label>
    </div>
    <p role="status" class="lab-result">{{ files.find(f=>!tools.includes(f)) ? '缺少' + files.find(f=>!tools.includes(f)) + '，点击补上。' : '文件已齐。运行前还要核对版本、许可和设备容量。' }}</p>
  </template>
  <template v-else-if="lesson === 24">
    <p class="lab-prompt">10 亿个权重 · 仅计数值存储</p>
    <div class="bits"><i v-for="i in 16" :key="i" :class="{ on:i <= [16,8,4][n]! }" /></div>
    <div class="lab-options">
      <button v-for="(bits,i) in [16,8,4]" :key="bits" :aria-pressed="n===i" @click="n=i">{{ bits }} 位</button>
    </div>
    <p role="status" class="lab-result">权重约 <strong>{{ [2,1,0.5][n] }} GB</strong>。量化省存储，LoRA 减少要训练的参数。</p>
  </template>
  <template v-else-if="lesson === 26">
    <p class="lab-prompt">3 箱书，每箱 4 本，借出 5 本。</p>
    <div class="trials">
      <span v-for="(ans,i) in [12,8,7,10]" :key="ans">{{ i < tries ? ans + (ans === 7 ? ' ✓' : ' ×') : '？' }}</span>
    </div>
    <label>尝试 {{ tries }} 次<input v-model.number="tries" aria-label="尝试次数" type="range" min="1" max="4"></label>
    <p class="lab-result" role="status">{{ tries < 3 ? '还没有答案通过验算，增加尝试次数。' : '第 3 次通过验算。更多尝试会增加计算成本。' }}</p>
  </template>
  <template v-else>
    <p class="lab-prompt">{{ lesson===6 ? '我喜欢' : lesson===8 ? '训练句　小猫爱吃鱼' : lesson===25 ? '3 箱书，每箱 4 本，借出 5 本，还剩多少？' : '清晨，我泡了一杯' }} <strong v-if="lesson===18">{{ result || '？' }}</strong></p>
    <div class="bars">
      <div v-for="(p,i) in probs" :key="i"><span>{{ words[i] }}</span><i><b :style="{width:p*100+'%'}"/></i>{{ (p*100).toFixed(1) }}%</div>
    </div>
    <template v-if="lesson===18">
      <label>温度　{{ temperature.toFixed(1) }}<input v-model.number="temperature" type="range" aria-label="温度" min="0.2" max="2" step="0.1" @input="result=''"></label>
      <div class="lab-options"><button @click="sample">按概率抽一次</button><span>{{ temperature < 1 ? '低温更集中' : '升温让概率更接近' }}</span></div>
    </template>
    <template v-else-if="lesson===6">
      <div class="lab-options"><button :aria-pressed="added" @click="added=!added">{{ added ? '还原计数' : '每个词加 1 次' }}</button></div>
      <p class="lab-result" role="status">计数 {{ weights.join('、') }}。“编程”占 {{ weights[2] }}/{{ added ? 9 : 6 }}。</p>
    </template>
    <template v-else>
      <div class="lab-options">
        <button @click="sample">预测一次</button>
        <button @click="n+=3;result=''">{{ lesson===8 ? '训练一次' : '奖励正确答案' }}</button>
      </div>
      <p class="lab-result" role="status">{{ result ? '抽到“'+result+'”，预测不改参数。' : lesson===8 ? '训练提高“鱼”的概率，损失为 '+(-Math.log(probs[0]!)).toFixed(2) : '验算得到 7 本，奖励后增加它的权重。' }}</p>
    </template>
  </template>
</template>
<style scoped>
.files { display:grid;grid-template-columns:1fr 1fr;gap:12px }
.files label,.trials span { padding:15px 8px;background:#f4f6fc;border-radius:9px;text-align:center;font-size:17px }
.files input { margin-right:8px;accent-color:var(--lab-accent) }
.bits,.trials { display:flex;gap:5px;align-items:center;min-height:95px }
.bits i,.trials span { flex:1 }
.bits i { height:64px;border-radius:4px;background:#edf0f7 }
.bits .on,.bars b { background:#6980dd }
.bars div { display:grid;grid-template-columns:45px 1fr 62px;align-items:center;gap:10px;height:40px;font-size:16px;text-align:right }
.bars i { height:17px;background:#f1f3fa;border-radius:5px }
.bars b { display:block;height:100%;border-radius:inherit }
.bars div:nth-child(2) b { background:#51b49f }
.bars div:nth-child(3) b { background:#a387dc }
</style>
