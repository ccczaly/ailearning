import assert from 'node:assert/strict';
import test from 'node:test';
import { planDay, studyDate } from '../src/plan-day.ts';

test('study date switches at midnight in Shanghai', () => {
  assert.equal(studyDate(new Date('2026-12-31T15:59:59.999Z')), '2026-12-31');
  assert.equal(studyDate(new Date('2026-12-31T16:00:00Z')), '2027-01-01');
});

const date = '2026-12-15';
const tasks = [
  { date, id: 1, startMinute: 720, duration: 15, completed: false },
  { date, id: 2, startMinute: 480, duration: 20, completed: true },
  { date, id: 1, startMinute: 570, duration: 10, completed: false },
  { date: '2026-12-16', id: 3, startMinute: 480, duration: 30, completed: true },
];

test('home and calendar select the earliest unfinished part and count a split lesson once', () => {
  const day = planDay(tasks, date);
  assert.equal(day.status, 'pending');
  assert.equal(day.next, tasks[2]);
  assert.equal(day.total, 2);
  assert.equal(day.completed, 1);
  assert.equal(day.minutes, 45);
  assert.deepEqual(day.items, [tasks[1], tasks[2], tasks[0]]);
});

test('a completed day retains review links and differs from an unscheduled day', () => {
  const day = planDay(tasks, '2026-12-16');
  assert.equal(day.status, 'completed');
  assert.equal(day.next, undefined);
  assert.deepEqual(day.items, [tasks[3]]);
  assert.equal(planDay(tasks, '2026-12-17').status, 'empty');
});
