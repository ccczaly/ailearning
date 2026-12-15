import test from 'node:test';
import assert from 'node:assert/strict';
import { schedulePlan, moduleOrder, validSchedule } from '../src/learning-plan.ts';

const preferences = { goal: 'agent', level: 'beginner', minutes: 30, days: [1, 3] };
const lesson = { id: 1, slug: 'agents', title: '工具调用', module: 'Agent', minutes: 75, completed: false };
test('排程仅使用所选学习日，拆分长课节并遵守每日预算', () => {
  const tasks = schedulePlan([lesson], preferences, '2026-11-02');
  assert.deepEqual(tasks.map(item => [item.date, item.duration]), [['2026-11-02', 30], ['2026-11-04', 30], ['2026-11-09', 15]]);
  assert.deepEqual(tasks.map(item => [item.part, item.parts]), [[1, 3], [2, 3], [3, 3]]);
  assert.equal(tasks.reduce((sum, item) => sum + item.duration, 0), 75);
});
test('排除已完成课节，并使用当日剩余时间接续下一节', () => {
  const tasks = schedulePlan([{ ...lesson, completed: true }, { ...lesson, id: 2, minutes: 20 }, { ...lesson, id: 3, minutes: 20 }], preferences, '2026-11-03');
  assert.deepEqual(tasks.map(item => [item.id, item.date, item.duration]), [[2, '2026-11-04', 20], [3, '2026-11-04', 10], [3, '2026-11-09', 10]]);
});
test('全部完成或未选择学习日时没有待办', () => {
  assert.deepEqual(schedulePlan([{ ...lesson, completed: true }], preferences, '2026-11-02'), []);
  assert.deepEqual(schedulePlan([lesson], { ...preferences, days: [] }, '2026-11-02'), []);
});
test('基础和学习目标决定课程路径', () => {
  assert.deepEqual(moduleOrder(preferences), ['engineering-basics', 'llm-app-dev', 'agents']);
  assert.deepEqual(moduleOrder({ ...preferences, goal: 'rag', level: 'familiar' }), ['llm-app-dev', 'rag']);
});

test('支持一分钟及超过一小时的任意整数预算', () => {
  const minuteTasks = schedulePlan([{ ...lesson, minutes: 3 }], { ...preferences, minutes: 1 }, '2026-11-02');
  assert.deepEqual(minuteTasks.map(item => item.duration), [1, 1, 1]);
  const longTasks = schedulePlan([lesson], { ...preferences, minutes: 127 }, '2026-11-02');
  assert.deepEqual(longTasks.map(item => [item.date, item.duration]), [['2026-11-02', 75]]);
});

test('具体日期的多个时段按分钟排课，保留中间休息', () => {
  const schedule = [
    { date: '2026-11-09', weekday: 1, slots: [{ startTime: '09:17', endTime: '09:37' }, { startTime: '14:00', endTime: '14:30' }] },
    { date: '2026-11-10', weekday: 2, slots: [{ startTime: '16:00', endTime: '16:25' }] },
  ];
  const tasks = schedulePlan([lesson], { ...preferences, schedule }, '2026-11-09');
  assert.deepEqual(tasks.map(task => [task.date, task.startMinute, task.endMinute, task.duration]),
    [['2026-11-09', 557, 577, 20], ['2026-11-09', 840, 870, 30], ['2026-11-10', 960, 985, 25]]);
});
test('时段不足不向未设置日期排课，校验星期、重复日期和重叠', () => {
  const day = { date: '2026-11-09', weekday: 1, slots: [{ startTime: '23:59', endTime: '24:00' }] };
  assert.equal(schedulePlan([lesson], { ...preferences, schedule: [day] }, day.date).reduce((n,t) => n+t.duration,0), 1);
  assert.equal(validSchedule([{ ...day, weekday: 2 }]), false);
  assert.equal(validSchedule([day, day]), false);
  assert.equal(validSchedule([{ ...day, slots: [{ startTime: '10:00', endTime: '11:00' }, { startTime: '10:30', endTime: '12:00' }] }]), false);
  assert.equal(validSchedule([{ ...day, slots: [] }]), true);
});

test('全部课程按教学顺序覆盖已发布模块，工程基础只排一次，新课自动加入', () => {
  const route = ['engineering-basics', 'llm-basics', 'llm-app-dev', 'agents', 'rag', 'mcp', 'multimodal', 'app-engineering', 'deployment'];
  const all = { goal: 'all', level: 'beginner' };
  assert.deepEqual(moduleOrder(all), route);
  assert.deepEqual(moduleOrder(all, ['new-course', ...route.toReversed(), 'agents', '']), [...route, 'new-course']);
  assert.deepEqual(moduleOrder({ ...all, level: 'familiar' }, route), ['llm-basics', 'engineering-basics', ...route.slice(2)]);
  assert.deepEqual(moduleOrder(all, ['deployment', 'rag', 'agents']), ['agents', 'rag', 'deployment']);
  assert.deepEqual(moduleOrder(all, []), []);
});

test('调整时已完成时段保留原位，拆分后的剩余部分只占用空闲时间', () => {
  const days = [
    { date: '2026-11-09', weekday: 1, slots: [{ startTime: '09:10', endTime: '09:30' }] },
    { date: '2026-11-10', weekday: 2, slots: [{ startTime: '14:00', endTime: '14:20' }] },
  ];
  const done = { ...lesson, id: 2, minutes: 20, completed: true };
  const previous = {
    preferences: { ...preferences, schedule: days },
    tasks: [
      { ...done, date: days[0].date, startMinute: 550, endMinute: 570, duration: 20, part: 1, parts: 1 },
      { ...lesson, date: days[1].date, startMinute: 840, endMinute: 860, duration: 20, part: 1, parts: 1, blockId: 'manual' },
    ],
  };
  const schedule = [{ ...days[0], slots: [{ startTime: '09:00', endTime: '10:15' }] }, days[1]];
  const result = schedulePlan([done, lesson], { ...preferences, schedule }, days[0].date, previous);
  assert.deepEqual(result.map(t => [t.id, t.startMinute, t.endMinute]), [[1, 540, 550], [2, 550, 570], [1, 570, 615], [1, 840, 860]]);
  assert.deepEqual(result[1], previous.tasks[0]);
  assert.equal(result[3].blockId, 'manual');
  assert.deepEqual(result.filter(t => t.id === 1).map(t => [t.part, t.parts]), [[1, 3], [2, 3], [3, 3]]);
  assert.equal(previous.tasks[1].parts, 1);
});

test('重新创建或改变路线时不继承旧计划的拖动与拆分', () => {
  const schedule = [{ date: '2026-11-09', weekday: 1, slots: [{ startTime: '09:00', endTime: '10:15' }] }];
  const previous = { preferences: { ...preferences, schedule }, tasks: [
    { ...lesson, date: schedule[0].date, startMinute: 800, endMinute: 875, duration: 75, part: 1, parts: 1, blockId: 'manual' },
  ] };
  const fresh = schedulePlan([lesson], { ...preferences, schedule }, schedule[0].date);
  assert.equal(fresh[0].startMinute, 540);
  assert.deepEqual(schedulePlan([lesson], { ...preferences, schedule, goal: 'all' }, schedule[0].date, previous), fresh);
  assert.deepEqual(schedulePlan([lesson], { ...preferences, schedule, level: 'familiar' }, schedule[0].date, previous), fresh);
});
