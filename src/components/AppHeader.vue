<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { auth, logout } from '../auth';

defineProps<{ tutorDisabled?: boolean }>();
const emit = defineEmits<{ catalog: []; settings: []; tutor: [] }>();
const route = useRoute();
const router = useRouter();
const notice = ref('');
const signingOut = ref(false);

async function signOut() {
  if (signingOut.value) return;
  signingOut.value = true;
  notice.value = '';
  try {
    await logout();
    await router.replace('/login');
  } catch {
    notice.value = '退出失败，请检查网络后重试。';
  } finally {
    signingOut.value = false;
  }
}
</script>

<template>
  <header class="topbar">
    <RouterLink class="brand" :to="{ name: 'home' }"><span aria-hidden="true">✦</span> LearnAI</RouterLink>
    <nav aria-label="主导航">
      <RouterLink :to="{ name: 'home' }" :class="{ active: route.name === 'home' }">首页</RouterLink>
      <button type="button" aria-haspopup="dialog" :class="{ active: route.name === 'knowledge' }"
        :aria-current="route.name === 'knowledge' ? 'page' : undefined" @click="emit('catalog')">课程目录</button>
      <RouterLink :to="{ name: 'learning-plan' }" :class="{ active: route.name === 'learning-plan' }">学习计划</RouterLink>
      <button type="button" aria-haspopup="dialog" @click="emit('settings')">设置</button>
    </nav>
    <div class="header-actions">
      <button type="button" class="app-button app-button--secondary app-button--compact home-tutor" aria-haspopup="dialog" :disabled="tutorDisabled" @click="emit('tutor')">小包子助教</button>
      <span class="user-name" :title="auth.user?.displayName">{{ auth.user?.displayName }}</span>
      <div class="avatar" aria-hidden="true">{{ auth.user?.displayName.slice(0, 1) }}</div>
      <button type="button" :disabled="signingOut" @click="signOut">退出登录</button>
    </div>
  </header>
  <div v-if="notice" class="app-toast" role="status">
    <span>{{ notice }}</span>
    <button type="button" aria-label="关闭提示" @click="notice = ''">×</button>
  </div>
</template>

<style scoped>
.topbar {
  height: var(--app-header-height);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 0 3.2%;
  gap: 90px;
  background: #fff;
  white-space: nowrap;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 23px;
  font-weight: 750;
  letter-spacing: -.7px;
}
.brand > span { color: #6787ed; font-size: 32px; }
nav {
  height: 100%;
  display: grid;
  /* 按各项字数固定列宽，切换当前项时加粗不会移动相邻入口。 */
  grid-template-columns: 2em 4em 4em 2em;
  gap: 36px;
  font-size: 14px;
}
nav a, nav button {
  height: 100%;
  display: grid;
  place-items: center;
  position: relative;
  padding: 0;
  color: var(--app-muted);
}
nav :is(a, button):not(.active):hover { color: var(--app-primary-hover); }
nav .active { font-weight: 600; color: var(--app-text); }
nav .active::after {
  content: "";
  position: absolute;
  bottom: 7px;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--app-primary);
  border-radius: 4px;
}
.header-actions {
  margin-left: auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 24px;
}
.header-actions button:disabled { opacity: .55; cursor: wait; }
.user-name {
  max-width: 12em;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--app-muted);
  font-size: 12px;
}
.avatar {
  flex: none;
  height: 34px;
  width: 34px;
  display: grid;
  place-items: center;
  background: #edf1fc;
  border: 3px solid white;
  border-radius: 50%;
  color: #7180b5;
}
@media (max-width: 1050px) {
  .topbar, nav, .header-actions { gap: 18px; }
}
@media (max-width: 800px) {
  .topbar { height: auto; flex-wrap: wrap; gap: 0; padding-top: 6px; }
  nav { order: 1; width: 100%; height: 44px; justify-content: space-evenly; }
  .header-actions { gap: 8px; }
  .user-name, .avatar { display: none; }
}
@media (max-width: 360px) {
  .brand { font-size: 20px; gap: 5px; }
  .brand > span { font-size: 26px; }
  .home-tutor { padding-inline: 7px; }
  .header-actions > button:last-child { padding-inline: 0; }
}
</style>
