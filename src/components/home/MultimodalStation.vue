<script setup lang="ts">
defineProps<{
  left?: number;
  top?: number;
  highlight?: 'time' | 'platform';
  departed?: boolean;
}>();
</script>
<template>
  <svg viewBox="0 0 500 190" role="img"
    :aria-label="'站台时刻牌，G86，计划开车 08:42，3 站台。' + (departed ? '实际发车 08:45。' : '左下角有行李姓名牌。')">
    <rect width="500" height="190" fill="#e4efff"/>
    <circle cx="105" cy="59" r="34" fill="#ffc565"/>
    <path d="M0 108 36 81 59 92 80 80 110 104 157 74 236 129H0Z" fill="#a5bedf"/>
    <path d="M0 133h500v57H0Z" fill="#c6d3e6"/>
    <path d="M0 172h500" stroke="#fff" stroke-width="7" stroke-dasharray="30 8"/>
    <path d="M18 0h464v10H18ZM40 0h11v112H40Zm185 0h9v28h-9zm212 0h9v28h-9Z" fill="#7d97b8"/>
    <g v-if="!departed">
      <path d="M0 65h68c24 0 51 17 84 46 18 15 6 28-16 28H0Z" fill="#fff"/>
      <path d="M75 71q27 2 64 35h-29Z" fill="#344d79"/>
      <path d="M0 119h160l-2 7H0z" fill="#ef8e56"/>
      <rect v-for="x in [8,40]" :key="x" :x="x" y="79" width="25" height="22" rx="5" fill="#4776b3"/>
      <path d="M127 149v-16h23v16" fill="none" stroke="#344d79" stroke-width="5"/>
      <rect x="112" y="143" width="55" height="45" rx="8" fill="#8067cb"/>
      <path d="M127 152v27m13-27v27m13-27v27" stroke="#a598e5" stroke-width="5" stroke-linecap="round"/>
      <rect x="9" y="139" width="112" height="37" rx="7" fill="#fff"/>
      <circle cx="108" cy="158" r="4" fill="#8198b4"/>
      <path d="M108 158 130 134" stroke="#405372" stroke-width="2"/>
      <text x="55" y="165" font-size="21" fill="#374e73">小林</text>
    </g>
    <rect x="177" y="24" width="310" height="103" rx="9" fill="#283f70"/>
    <path d="M177 65V33q0-9 9-9h292q9 0 9 9v32Z" fill="#4966ab"/>
    <g fill="white" font-size="22">
      <text x="224" y="53">车次</text>
      <text x="329" y="53">计划发车</text>
      <text x="440" y="53">站台</text>
    </g>
    <g fill="#fff" font-size="31" font-weight="600">
      <text x="224" y="106">G86</text>
      <text x="329" y="106" fill="#ffda75">08:42</text>
      <text x="440" y="106" fill="#8ee9d8">3</text>
    </g>
    <rect v-if="highlight" :x="highlight === 'time' ? 270 : 398" :width="highlight === 'time' ? 118 : 82"
      y="28" height="95" fill="none" stroke="#ffcd63" stroke-width="4" rx="6"/>
    <g v-if="departed">
      <rect x="176" y="135" width="312" height="47" rx="8" fill="#196f63"/>
      <text x="332" y="167" fill="#fff" font-size="25">G86 实际发车 08:45</text>
    </g>
    <g v-if="left !== undefined || top !== undefined">
      <path :d="`M0 0H500V190H0Z M${left ?? 168} ${top ?? 0}H500V${top === undefined ? 190 : 132}H${left ?? 168}Z`"
        fill="#1a2746" opacity=".55" fill-rule="evenodd"/>
      <rect :x="left ?? 168" :y="top ?? 0" :width="500 - (left ?? 168)" :height="top === undefined ? 190 : 132 - top"
        fill="none" stroke="#ffcd63" stroke-width="4"/>
    </g>
  </svg>
</template>
<style scoped>
svg { display:block; width:100%; border-radius:13px; }
text { text-anchor:middle; font-family:var(--font-ui); }
</style>
