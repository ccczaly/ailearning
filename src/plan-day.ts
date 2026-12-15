import type { PlanTask } from './learning-plan';

// Keep the calendar and the assistant on the same day, even outside China.
const shanghaiDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' });
export function studyDate(now = new Date()) {
  return shanghaiDate.format(now);
}

export function planDay(tasks: readonly PlanTask[], date: string) {
  const items = tasks.filter(task => task.date === date)
    .sort((a, b) => (a.startMinute ?? 0) - (b.startMinute ?? 0));
  const next = items.find(task => !task.completed);
  const minutes = items.reduce((sum, item) => sum + item.duration, 0);
  const total = new Set(items.map(item => item.id)).size;
  const completed = new Set(items.filter(item => item.completed).map(item => item.id)).size;
  const status = !items.length ? 'empty' : next ? 'pending' : 'completed';
  return { date, items, next, minutes, total, completed, status };
}
