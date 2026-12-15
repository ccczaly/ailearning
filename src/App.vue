<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { auth, restore } from './auth';
import { verifySession } from './api';
const router = useRouter();
const route = useRoute();
function expired() { void router.replace({ path: '/login', query: { reason: 'expired' } }); }
function checkSession() {
  if (auth.user && document.visibilityState === 'visible') void verifySession(restore).catch(() => {});
}
function onPageShow(event: PageTransitionEvent) {
  if (event.persisted) checkSession();
}
onMounted(() => {
  window.addEventListener('auth-expired', expired);
  window.addEventListener('focus', checkSession);
  window.addEventListener('pageshow', onPageShow);
  // Check the account before child views refresh their data on this same event.
  document.addEventListener('visibilitychange', checkSession, true);
});
onUnmounted(() => {
  window.removeEventListener('auth-expired', expired);
  window.removeEventListener('focus', checkSession);
  window.removeEventListener('pageshow', onPageShow);
  document.removeEventListener('visibilitychange', checkSession, true);
});
</script>
<template>
  <RouterView v-if="!route.meta.requiresAuth || auth.user" :key="auth.user?.id" />
</template>
