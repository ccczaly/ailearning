<script setup lang="ts">
const icons = {
  folder: 'M2 18V5a1 1 0 0 1 1-1h6l3 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM2 10h20',
  code: 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  terminal: 'M2 4h20v16H2zM6 9l3 3-3 3m6 0h5',
  file: 'M5 2h9l5 5v15H5zM13 2v6h6M9 12h6m-6 5h5',
  db: 'M3 6a9 4 0 1 0 18 0 9 4 0 1 0-18 0v12a9 4 0 0 0 18 0V6M3 12a9 4 0 0 0 18 0',
  user: 'M7 7a5 5 0 1 0 10 0 5 5 0 1 0-10 0ZM3 21v-1c0-8 18-8 18 0v1',
  bot: 'M4 7h16v13H4zM12 3v4m-4 5v1m8-1v1m-6 4h4M2 12v4m20-4v4',
  chat: 'M3 4h18v14H9l-6 4zM7 9h10M7 13h6',
  server: 'M3 3h18v7H3zM3 14h18v7H3zM7 6.5h1M7 17.5h1',
  lock: 'M4 10h16v11H4zM7 10V7a5 5 0 0 1 10 0v3M12 14v3',
  box: 'M12 2l10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10M7 4.5l10 5',
  branch: 'M5 7v10m0-10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5m0 10a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M5 15c1-5 13 0 13-8m0 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5',
};
defineProps<{ steps: [keyof typeof icons, string, string][] }>();
</script>
<template>
  <div class="pipeline">
    <div v-for="([icon, title, value], index) in steps" :key="index">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path :d="icons[icon]" /></svg>
      <b>{{ title }}</b>
      <span>{{ value }}</span>
    </div>
  </div>
</template>
<style scoped>
.pipeline { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); text-align:center; gap:8px; }
.pipeline div { position:relative; color:var(--lab-accent); }
.pipeline div:nth-child(2) { color:#805abc; }
.pipeline div:nth-child(3) { color:var(--lab-green); }
.pipeline div + div::before { content:"→"; position:absolute; color:#8d9cba; top:0; line-height:58px; font-size:24px; left:-4px; transform:translateX(-50%); }
svg { display:block; width:58px; height:58px; margin:0 auto 9px; border-radius:18px; padding:12px; background:color-mix(in srgb,currentColor 9%,white); stroke:currentColor; fill:none; stroke-width:1.55; stroke-linejoin:round; stroke-linecap:round; }
b, span { display:block; color:#263754; font-size:clamp(15px,3.5cqw,18px); overflow-wrap:anywhere; }
span { color:var(--lab-muted); font-size:clamp(13px,3cqw,16px); }
</style>
