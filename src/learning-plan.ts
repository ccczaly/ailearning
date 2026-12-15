export type StudyDay = { date: string; weekday: number; slots: { startTime: string; endTime: string }[] };
export type Preferences = { goal: string; level: string; minutes: number; days: number[]; startTime?: string; schedule?: StudyDay[] };
export type PlanLesson = { id: number; slug: string; title: string; module: string; minutes: number; completed: boolean };
export type PlanTask = PlanLesson & { date: string; duration: number; part: number; parts: number; blockId?: string | null; startMinute?: number; endMinute?: number };
export type SavedPlan = { version: 1; preferences: Preferences; started: string; tasks: PlanTask[] };
export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function schedulePlan(lessons: PlanLesson[], preferences: Preferences, start: string, previous?: SavedPlan | null): PlanTask[] {
  if (preferences.schedule) {
    const sameRoute = previous && previous.preferences.goal === preferences.goal && previous.preferences.level === preferences.level;
    return scheduleDatedPlan(lessons, preferences.schedule, sameRoute ? previous : undefined);
  }
  if (!preferences.days.length || !Number.isSafeInteger(preferences.minutes) || preferences.minutes < 1) return [];
  const date = new Date(`${start}T12:00:00`);
  const tasks: PlanTask[] = [];
  let remaining = preferences.minutes;
  function nextDay() { date.setDate(date.getDate() + 1); remaining = preferences.minutes; }
  function seekDay() { while (!preferences.days.includes(date.getDay())) nextDay(); }
  seekDay();
  for (const lesson of lessons.filter(item => !item.completed)) {
    let minutes = Math.max(1, lesson.minutes);
    const pieces: PlanTask[] = [];
    while (minutes > 0) {
      if (!remaining) { nextDay(); seekDay(); }
      const duration = Math.min(minutes, remaining);
      pieces.push({ ...lesson, date: dateKey(date), duration, part: pieces.length + 1, parts: 0 });
      minutes -= duration; remaining -= duration;
    }
    pieces.forEach(piece => { piece.parts = pieces.length; tasks.push(piece); });
  }
  return tasks;
}
const fullRoute = ['llm-basics', 'engineering-basics', 'llm-app-dev', 'agents', 'rag', 'mcp', 'multimodal', 'app-engineering', 'deployment'];
export function moduleOrder(preferences: Preferences, availableSlugs: string[] = fullRoute): string[] {
  if (preferences.goal === 'all') {
    const available = new Set(availableSlugs.filter(Boolean));
    const order = preferences.level === 'beginner' ? ['engineering-basics', ...fullRoute] : fullRoute;
    // Keep the teaching order for known courses, then append new ones in catalog order.
    return [...new Set([...order, ...available])].filter(slug => available.has(slug));
  }
  const target = preferences.goal === 'agent' ? ['llm-app-dev', 'agents']
    : preferences.goal === 'rag' ? ['llm-app-dev', 'rag']
    : preferences.goal === 'app' ? ['llm-app-dev'] : ['llm-basics', 'llm-app-dev'];
  return preferences.level === 'beginner' ? ['engineering-basics', ...target] : target;
}

export function minuteOf(time: string): number { const [hour = 0, minute = 0] = time.split(':').map(Number); return hour * 60 + minute; }
export function validSchedule(days: StudyDay[]): boolean {
  const seen = new Set<string>();
  return days.length > 0 && days.every(day => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day.date) || seen.has(day.date)) return false;
    seen.add(day.date);
    const date = new Date(day.date + 'T12:00:00');
    if (Number.isNaN(date.getTime()) || dateKey(date) !== day.date || (date.getDay() || 7) !== day.weekday) return false;
    let end = -1;
    return day.slots.every(slot => {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.startTime) || !/^(?:([01]\d|2[0-3]):[0-5]\d|24:00)$/.test(slot.endTime)) return false;
      const start = minuteOf(slot.startTime); const finish = minuteOf(slot.endTime);
      if (start < end || finish <= start) return false;
      end = finish; return true;
    });
  });
}
export function groupTasksBy<K extends 'date' | 'id'>(tasks: PlanTask[], field: K) {
  const groups = new Map<PlanTask[K], PlanTask[]>();
  for (const task of tasks) {
    const group = groups.get(task[field]);
    if (group) group.push(task);
    else groups.set(task[field], [task]);
  }
  return groups;
}

// A completed or manually placed task can occupy part of a slot, including its middle.
export function freeIntervals(slots: StudyDay['slots'], occupied: PlanTask[]) {
  const tasks = occupied.filter(task => task.startMinute != null && task.endMinute != null)
    .sort((a, b) => a.startMinute! - b.startMinute!);
  const free: { start: number; end: number }[] = [];
  for (const slot of slots) {
    let cursor = minuteOf(slot.startTime);
    const end = minuteOf(slot.endTime);
    for (const task of tasks) {
      if (task.startMinute! >= end) break;
      if (task.startMinute! > cursor) free.push({ start: cursor, end: task.startMinute! });
      cursor = Math.max(cursor, task.endMinute!);
    }
    if (cursor < end) free.push({ start: cursor, end });
  }
  return free;
}

function sameSlots(old?: StudyDay['slots'], next?: StudyDay['slots']) {
  return old === next || (old && next && old.length === next.length &&
    old.every((slot, i) => slot.startTime === next[i]!.startTime && slot.endTime === next[i]!.endTime));
}

export function scheduleDatedPlan(lessons: PlanLesson[], days: StudyDay[], previous?: SavedPlan): PlanTask[] {
  if (!validSchedule(days)) return [];
  const catalog = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const remaining = new Map(lessons.map(lesson => [lesson.id, Math.max(1, lesson.minutes)]));
  const before = new Map(previous?.preferences.schedule?.map(day => [day.date, day.slots]));
  const after = new Map(days.map(day => [day.date, day.slots]));
  const tasks: PlanTask[] = [];
  for (const task of previous?.tasks ?? []) {
    const lesson = catalog.get(task.id);
    if (!lesson || lesson.slug !== task.slug || task.startMinute == null || task.endMinute == null) continue;
    const slots = after.get(task.date);
    // Older plans may already have been dragged outside their original availability.
    const unchanged = sameSlots(before.get(task.date), slots);
    const stillFits = slots?.some(slot => minuteOf(slot.startTime) <= task.startMinute! && minuteOf(slot.endTime) >= task.endMinute!);
    if (!lesson.completed && !unchanged && !stillFits) continue;
    tasks.push({ ...task, ...lesson });
    remaining.set(task.id, remaining.get(task.id)! - task.duration);
  }

  const reserved = groupTasksBy(tasks, 'date');
  const pending = lessons.filter(lesson => !lesson.completed && remaining.get(lesson.id)! > 0);
  let index = 0;
  for (const day of [...days].sort((a,b) => a.date.localeCompare(b.date))) {
    // A vacated slot from a pre-sync drag must not pull another day's tasks back into it.
    if (previous?.tasks.length && sameSlots(before.get(day.date), day.slots)) continue;
    for (const { start, end } of freeIntervals(day.slots, reserved.get(day.date) ?? [])) {
      let cursor = start;
      while (cursor < end && index < pending.length) {
        const lesson = pending[index]!;
        const left = remaining.get(lesson.id)!;
        const duration = Math.min(left, end - cursor);
        tasks.push({ ...lesson, date: day.date, duration, startMinute: cursor, endMinute: cursor + duration, part: 0, parts: 0 });
        cursor += duration;
        remaining.set(lesson.id, left - duration);
        if (duration === left) index++;
      }
    }
  }
  tasks.sort((a, b) => a.date.localeCompare(b.date) || a.startMinute! - b.startMinute!);
  for (const pieces of groupTasksBy(tasks, 'id').values()) {
    pieces.forEach((piece, index) => { piece.part = index + 1; piece.parts = pieces.length; });
  }
  return tasks;
}
