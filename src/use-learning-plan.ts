import { onMounted, onUnmounted, ref, shallowRef } from 'vue';
import { api } from './api';
import { studyDate } from './plan-day';
import type { SavedPlan } from './learning-plan';

// Each mounted view gets a fresh snapshot. Undefined is pending, null is confirmed empty.
export function useLearningPlan(canRefresh = () => true) {
  const saved = shallowRef<SavedPlan | null>();
  const today = ref(studyDate());
  const loadError = ref(false);
  let pending: AbortController | undefined;
  let midnight: number;

  async function loadPlan() {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    if (loadError.value) saved.value = undefined;
    const previous = saved.value;
    loadError.value = false;
    try {
      const plan = await api<SavedPlan | undefined>('/learning/plan', { signal: request.signal });
      if (request.signal.aborted || saved.value !== previous) return;
      if (plan && !Array.isArray(plan.tasks)) throw new Error('Invalid plan');
      saved.value = plan ?? null;
    } catch {
      if (!request.signal.aborted && saved.value === previous) loadError.value = true;
    } finally {
      if (pending === request) pending = undefined;
    }
  }

  function refreshDay() {
    window.clearTimeout(midnight);
    today.value = studyDate();
    const next = Date.parse(today.value + 'T00:00:00+08:00') + 86_400_000;
    midnight = window.setTimeout(refreshDay, Math.max(1, next - Date.now()));
    if (!document.hidden && (saved.value === undefined || canRefresh())) void loadPlan();
  }
  function onVisibilityChange() {
    if (document.visibilityState === 'visible') refreshDay();
  }
  onMounted(() => {
    refreshDay();
    document.addEventListener('visibilitychange', onVisibilityChange);
  });
  onUnmounted(() => {
    pending?.abort();
    window.clearTimeout(midnight);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  });
  return { saved, today, loadError, loadPlan };
}
