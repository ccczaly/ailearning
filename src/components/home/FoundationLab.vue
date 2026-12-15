<script setup lang="ts">
import FoundationDialogue from './FoundationDialogue.vue';
import FoundationMath from './FoundationMath.vue';
import FoundationLanguage from './FoundationLanguage.vue';
import FoundationPractice from './FoundationPractice.vue';

defineProps<{ lesson: number }>();
const questions: Record<number, string> = {
  1: '只看一句回复，能认出机器吗？',
  2: '追问一句，谁会露出破绽？',
  3: '只有一条规则，也能陪你聊天？',
  4: '加一个“不”，它还听得懂吗？',
  6: '没见过“喜欢编程”，概率就是零？',
  7: '狗和鱼，哪个词的用法更像“猫”？',
  8: '多问几次，模型就会变聪明？',
  9: '遮住哪个词，能练出不同本领？',
  10: '今天的“苹果”能吃吗？',
  11: '读到最后，还记得开头的暗号吗？',
  12: '翻译“昨天”时，该看哪里？',
  13: '包裹送了吗？看哪个词最关键？',
  14: '续写时，能偷看后面的字吗？',
  15: '同一道填空题，GPT 和 BERT 看见什么？',
  16: '教会 AI 一个暗号，换个对话还记得吗？',
  17: '给几个例子，AI 就能照着做？',
  18: '调高温度，早餐会有什么变化？',
  19: '怎么把故事接龙变成查快递？',
  20: '哪条回复更让人放心？',
  21: '借走几本书，AI 会漏算哪一步？',
  22: '新开一个对话，还知道你喝什么吗？',
  23: '下载了模型，为什么还聊不起来？',
  24: '想把模型装进电脑，能省多少空间？',
  25: '答对得一分，下次会怎么选？',
  26: '多试几次，就能算对吗？',
  28: '这个快递助手能上线吗？',
};
</script>

<template>
  <div class="lab-scene">
    <h2>{{ questions[lesson] }}</h2>
    <FoundationDialogue v-if="lesson <= 4 || lesson === 20 || lesson === 22" :lesson="lesson" />
    <FoundationMath v-else-if="[6, 8, 18, 23, 24, 25, 26].includes(lesson)" :lesson="lesson" />
    <FoundationLanguage v-else-if="lesson <= 15" :lesson="lesson" />
    <FoundationPractice v-else :lesson="lesson" />
  </div>
</template>
