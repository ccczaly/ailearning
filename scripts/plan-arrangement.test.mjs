import test from 'node:test';
import assert from 'node:assert/strict';
import { moveTasks, syncArrangement, taskKey } from '../src/plan-arrangement.ts';
import { schedulePlan, validSchedule } from '../src/learning-plan.ts';
const task = (id, start, duration = 20, extra = {}) => ({ id, slug: 'agents', title: `lesson ${id}`, module: 'Agent', minutes: duration, completed: false, date: '2026-11-13', duration, startMinute: start, endMinute: start + duration, part: 1, parts: 1, ...extra });
test('moves a whole block across dates while keeping sections and lengths', () => {
 const source = [task(1,540),task(2,560),task(3,600)];
 const result = moveTasks(source,source.slice(0,2).map(taskKey),'2026-11-14',600,'merged');
 assert.deepEqual(result.filter(t => t.blockId === 'merged').map(t => [t.id,t.startMinute,t.endMinute]),[[1,600,620],[2,620,640]]);
 assert.equal(source[0].date,'2026-11-13');
 assert.equal(result.find(t => t.id === 3).startMinute,600);
});
test('extracts one section and merges it after another without moving siblings', () => {
 const source = [task(1,540,20,{blockId:'old'}),task(2,560,20,{blockId:'old'}),task(3,600,20,{blockId:'target'})];
 const result = moveTasks(source,[taskKey(source[1])],'2026-11-13',620,'target');
 assert.equal(result.find(t => t.id === 1).blockId,'old');
 assert.deepEqual(result.filter(t => t.blockId === 'target').map(t => t.id),[3,2]);
});
test('rejects overlaps, cross-day moves and completed sections', () => {
 const source = [task(1,540),task(2,600)];
 assert.throws(() => moveTasks(source,[taskKey(source[0])],'2026-11-13',610,'x'),/已有安排/);
 assert.throws(() => moveTasks(source,[taskKey(source[0])],'2026-11-13',1430,'x'),/跨越/);
 assert.throws(() => moveTasks([task(1,540,20,{completed:true})],['agents:1:1'],'2026-11-13',600,'x'),/待学/);
});

test('dragging Monday to Wednesday survives an AI edit to Friday, including pre-sync data', () => {
  const dates = ['2026-11-09', '2026-11-11', '2026-11-13'];
  const schedule = dates.map((date, i) => ({ date, weekday: 2 * i + 1, slots: [{ startTime: '09:00', endTime: '09:20' }] }));
  const preferences = { goal: 'agent', level: 'familiar', schedule };
  const lessons = [1, 2, 3].map(id => ({ id, slug: 'agents', title: 'lesson ' + id, module: 'Agent', minutes: 20, completed: false }));
  const tasks = schedulePlan(lessons, preferences, dates[0]);
  const moved = moveTasks(tasks, [taskKey(tasks[0])], dates[1], 600, 'manual');
  const saved = syncArrangement({ preferences, tasks }, moved);
  assert.equal(validSchedule(saved.preferences.schedule), true);
  assert.deepEqual(saved.preferences.schedule[0].slots, []);
  assert.deepEqual(saved.preferences.schedule[1].slots, [{ startTime: '09:00', endTime: '09:20' }, { startTime: '10:00', endTime: '10:20' }]);
  assert.equal(schedule[0].slots.length, 1);
  for (const plan of [saved, { preferences, tasks: moved }]) {
    const edited = plan.preferences.schedule.map(day => day.weekday === 5 ? { ...day, slots: [{ startTime: '20:00', endTime: '20:20' }] } : day);
    const preview = schedulePlan(lessons, { ...preferences, schedule: edited }, dates[0], plan);
    assert.deepEqual(preview.map(t => [t.id, t.date, t.startMinute]), [[2, dates[1], 540], [1, dates[1], 600], [3, dates[2], 1200]]);
    assert.equal(preview[1].blockId, 'manual');
  }
});

test('a split preserves existing slot boundaries, a move keeps free time and admits a new date up to midnight', () => {
  const day = { date: '2026-11-13', weekday: 5, slots: [{ startTime: '09:00', endTime: '09:20' }, { startTime: '09:20', endTime: '10:00' }] };
  const rest = { date: '2026-11-14', weekday: 6, slots: [] };
  const saved = { preferences: { goal: 'agent', level: 'familiar', schedule: [day, rest] }, tasks: [task(1, 540), task(2, 560)] };
  const split = syncArrangement(saved, saved.tasks.map(t => ({ ...t, blockId: 'split-' + t.id })));
  assert.deepEqual(split.preferences, saved.preferences);
  const moved = syncArrangement(split, moveTasks(split.tasks, [taskKey(split.tasks[1])], '2026-11-15', 1420, 'late'));
  assert.deepEqual(moved.preferences.schedule, [
    { ...day, slots: [day.slots[0], { startTime: '09:40', endTime: '10:00' }] },
    rest, { date: '2026-11-15', weekday: 7, slots: [{ startTime: '23:40', endTime: '24:00' }] },
  ]);
  assert.equal(validSchedule(moved.preferences.schedule), true);
});
