import { freeIntervals, groupTasksBy, type PlanTask, type SavedPlan, type StudyDay } from './learning-plan.ts';
export const taskKey = (task: PlanTask) => `${task.slug}:${task.id}:${task.part}`;
export function moveTasks(tasks: PlanTask[], keys: string[], date: string, start: number, blockId: string): PlanTask[] {
  const moving = tasks.filter(task => keys.includes(taskKey(task))).sort((a,b) => a.date.localeCompare(b.date) || (a.startMinute ?? 0) - (b.startMinute ?? 0));
  if (!moving.length || moving.some(task => task.completed)) throw new Error('请选择待学小节');
  const duration = moving.reduce((sum, task) => sum + task.duration, 0);
  if (!Number.isInteger(start) || start < 0 || start + duration > 1440) throw new Error('课程不能跨越当天，请调整开始时间');
  if (tasks.some(task => !keys.includes(taskKey(task)) && task.date === date && (task.startMinute ?? 0) < start + duration && (task.endMinute ?? 0) > start)) throw new Error('这个时间已有安排，请选择空闲时段');
  let cursor = start;
  const updates = new Map(moving.map(task => {
    const value = { ...task, date, startMinute: cursor, endMinute: cursor + task.duration, blockId };
    cursor += task.duration;
    return [taskKey(task), value];
  }));
  return tasks.map(task => updates.get(taskKey(task)) ?? task).sort((a,b) => a.date.localeCompare(b.date) || (a.startMinute ?? 0) - (b.startMinute ?? 0));
}

function clock(minute: number) {
  return String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
}

/** Move the occupied minutes together with their tasks, retaining unused study time and rest days. */
export function syncArrangement(saved: SavedPlan, nextTasks: PlanTask[]): SavedPlan {
  const days = new Map(saved.preferences.schedule?.map(day => [day.date, day]));
  const before = groupTasksBy(saved.tasks, 'date');
  const after = groupTasksBy(nextTasks, 'date');
  for (const date of new Set([...before.keys(), ...after.keys()])) {
    const day = days.get(date);
    const original = before.get(date) ?? [];
    const next = after.get(date) ?? [];
    // A split changes the block IDs only. Leave its user-defined slot boundaries intact.
    if (day && original.length === next.length && original.every((task, index) =>
      task.startMinute === next[index]!.startMinute && task.endMinute === next[index]!.endMinute)) continue;
    const intervals = freeIntervals(day?.slots ?? [], original);
    for (const task of next) {
      if (task.startMinute != null && task.endMinute != null) intervals.push({ start: task.startMinute, end: task.endMinute });
    }
    const slots: StudyDay['slots'] = [];
    for (const { start, end } of intervals.sort((a, b) => a.start - b.start)) {
      const previous = slots.at(-1);
      if (previous && previous.endTime >= clock(start)) {
        if (clock(end) > previous.endTime) previous.endTime = clock(end);
      } else slots.push({ startTime: clock(start), endTime: clock(end) });
    }
    days.set(date, { date, weekday: new Date(date + 'T12:00:00').getDay() || 7, slots });
  }
  const schedule = [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
  return { ...saved, preferences: { ...saved.preferences, schedule }, tasks: nextTasks };
}
