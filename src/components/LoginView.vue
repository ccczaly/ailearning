<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { login, register } from '../auth';
import { ApiError } from '../api';
const route = useRoute();
const router = useRouter();
const username = ref('');
const password = ref('');
const confirmation = ref('');
const registering = computed(() => route.path === '/register');
const busy = ref(false);
const error = ref('');
// 开发阶段暂时隐藏背景视频，恢复时将开关设为 true。
const showBackgroundVideo = false;
const backgroundVideo = `${import.meta.env.BASE_URL}media/login-background.mp4`;
const backgroundPoster = `${import.meta.env.BASE_URL}media/login-background.jpg`;
watch(registering, () => { password.value = ''; confirmation.value = ''; error.value = ''; });
const message = computed(() => route.query.registered === '1' ? '注册成功，请使用新账号登录。' : route.query.reason === 'expired' ? '登录已过期，请重新登录。' : route.query.reason === 'unavailable' ? '暂时无法连接服务，请稍后重试。' : '');
async function submit() {
  if (busy.value) return;
  error.value = '';
  if (registering.value) {
    if (!/^[a-zA-Z0-9_.-]{3,64}$/.test(username.value.trim())) { error.value = '账号需为 3–64 位字母、数字、点、下划线或短横线。'; return; }
    if (password.value.length < 12 || new TextEncoder().encode(password.value).length > 72) { error.value = '密码至少 12 个字符，最多 72 个 UTF-8 字节。'; return; }
    if (password.value !== confirmation.value) { error.value = '两次输入的密码不一致。'; return; }
  }
  busy.value = true;
  try {
    if (registering.value) {
      await register(username.value.trim(), password.value);
      await router.replace({ path: '/login', query: { registered: '1' } });
    } else {
      await login(username.value.trim(), password.value);
      await router.replace('/');
    }
  }
  catch (failure) {
    error.value = failure instanceof ApiError
      ? failure.status === 429 ? '尝试次数过多，请等待一分钟后重试。'
        : failure.code === 'USERNAME_TAKEN' ? '该账号已被注册，请更换账号或返回登录。'
        : failure.code === 'INVALID_USERNAME' ? '账号需为 3–64 位字母、数字、点、下划线或短横线。'
        : failure.code === 'INVALID_PASSWORD' ? '密码至少 12 个字符，最多 72 个 UTF-8 字节。'
        : failure.code === 'INVALID_CREDENTIALS' ? '账号或密码错误，或账号已被禁用。'
        : failure.code === 'CSRF_INVALID' ? '页面验证已过期，请重新提交。'
        : '提交失败，请稍后重试。'
      : '无法连接服务，请检查网络后重试。';
  } finally { password.value = ''; confirmation.value = ''; busy.value = false; }
}
</script>
<template>
  <main class="login-page">
    <video
      v-if="showBackgroundVideo && !registering"
      class="login-background"
      :src="backgroundVideo"
      :poster="backgroundPoster"
      autoplay
      muted
      loop
      playsinline
      preload="metadata"
      aria-hidden="true"
      tabindex="-1"
    ></video>
    <div v-if="showBackgroundVideo && !registering" class="login-overlay" aria-hidden="true"></div>
    <section class="login-card">
      <div class="login-brand"><span aria-hidden="true">✦</span> LearnAI</div>
      <h1>{{ registering ? '创建账号' : '登录账号' }}</h1>
      <p v-if="message" role="status" class="login-message">{{ message }}</p>
      <form @submit.prevent="submit">
        <label for="username">账号</label>
        <input id="username" v-model="username" autocomplete="username" maxlength="64" required placeholder="请输入账号" :disabled="busy" />
        <label for="password">密码</label>
        <input id="password" v-model="password" type="password" :autocomplete="registering ? 'new-password' : 'current-password'" required placeholder="请输入密码" :disabled="busy" />
        <template v-if="registering">
          <p id="register-help" class="register-help">账号为 3–64 位字母、数字、点、下划线或短横线。密码至少 12 个字符，最多 72 个 UTF-8 字节。</p>
          <label for="confirmation">确认密码</label>
          <input id="confirmation" v-model="confirmation" type="password" autocomplete="new-password" required placeholder="请再次输入密码" :disabled="busy" />
        </template>
        <p v-if="error" role="alert" class="login-error">{{ error }}</p>
        <button class="app-button login-submit" type="submit" :disabled="busy">{{ busy ? '正在提交…' : registering ? '注册' : '登录' }}</button>
      </form>
      <p class="login-footnote">
        {{ registering ? '已有账号？' : '还没有账号？' }}
        <RouterLink v-if="!busy" :to="registering ? '/login' : '/register'">{{ registering ? '去登录' : '立即注册' }}</RouterLink>
      </p>
    </section>
  </main>
</template>
<style scoped>
.login-page { position: relative; isolation: isolate; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; padding: 16px; overflow: auto; background: var(--app-surface); }
.login-background { position: fixed; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; z-index: -2; }
.login-overlay { position: fixed; inset: 0; background: rgb(18 25 48 / 18%); pointer-events: none; z-index: -1; }
.login-card { width: min(100%, 440px); padding: clamp(20px, 6vw, 40px); background: white; border: 1px solid var(--app-line); border-radius: 16px; }
.login-brand { display: flex; align-items: center; gap: 10px; font-size: 23px; font-weight: 750; letter-spacing: -.7px; }
.login-brand span { font-size: 32px; color: #6787ed; }
h1 { margin: 18px 0; font-size: 28px; }
form { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; margin-top: 24px; }
label { font-weight: 600; }
input { width: 100%; padding: 13px 15px; border: 1px solid var(--app-line); background: var(--app-surface); border-radius: 10px; margin-bottom: 8px; }
.login-submit { margin-top: 6px; }
.login-submit:disabled { cursor: wait; }
.login-error { color: #af334e; margin: 0; }
.login-message { color: var(--app-primary-hover); background: var(--app-surface); padding: 12px; border-radius: 8px; }
.login-footnote { color: var(--app-muted); text-align: center; margin-bottom: 0; }
.register-help { color: var(--app-muted); font-size: 13px; margin: 0; }
.login-footnote a { color: var(--app-primary-hover); font-weight: 600; }
</style>
