import { reactive } from 'vue';
import { api, ApiError, clearCsrf, refreshCsrf, resetSession } from './api';
export interface User { id: number; username: string; displayName: string; roles: string[] }
export const auth = reactive<{ user: User | null; ready: boolean }>({ user: null, ready: false });
function setUser(user: User | null) {
  if (auth.user?.id !== user?.id) resetSession();
  auth.user = user;
}
window.addEventListener('auth-expired', () => setUser(null));
export async function restore() {
  try { setUser(await api<User>('/me', {}, auth.ready)); }
  catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    setUser(null);
  }
  auth.ready = true;
}
export async function login(username: string, password: string) {
  await refreshCsrf();
  await api('/auth/login', { method: 'POST', body: new URLSearchParams({ username, password }) }, false);
  clearCsrf();
  await restore();
}
export async function logout() {
  await refreshCsrf();
  await api('/auth/logout', { method: 'POST' });
  setUser(null);
}
export async function register(username: string, password: string) {
  await api('/auth/register', { method: 'POST', body: new URLSearchParams({ username, password }) }, false);
}
