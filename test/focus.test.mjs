import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rankTasks, pickFocusTask, startSession, elapsedMs,
  pauseSession, resumeSession, settleSession, finishSession,
  normalizeState,
} from '../worker/focus.js';

const tasks = [
  { id: 'later', title: 'Later', date: '2026-12-20', priority: 1, done: false },
  { id: 'today', title: 'Today', date: '2026-12-09', priority: 3, done: false },
  { id: 'overdue', title: 'Overdue', date: '2026-12-08', priority: 4, done: false },
  { id: 'done', title: 'Done', date: '2026-12-08', priority: 1, done: true },
];

test('suggests overdue then today before later tasks and excludes completed tasks', () => {
  assert.deepEqual(rankTasks(tasks, '2026-12-09').map(t => t.id), ['overdue', 'today', 'later']);
});

test('honors a manually selected active task and falls back when it is completed', () => {
  assert.equal(pickFocusTask(tasks, 'later', '2026-12-09')?.id, 'later');
  assert.equal(pickFocusTask(tasks, 'done', '2026-12-09')?.id, 'overdue');
});

test('timer pauses without counting time away, then resumes', () => {
  const started = startSession('today', 1_000, 5 * 60_000);
  assert.equal(elapsedMs(started, 31_000), 30_000);
  const paused = pauseSession(started, 31_000);
  assert.equal(elapsedMs(paused, 100_000), 30_000);
  const resumed = resumeSession(paused, 100_000);
  assert.equal(elapsedMs(resumed, 130_000), 60_000);
});

test('timer settles at its duration without completing the task', () => {
  const started = startSession('today', 1_000, 5_000);
  const settled = settleSession(started, 20_000);
  assert.equal(settled.status, 'finished');
  assert.equal(settled.elapsedMs, 5_000);
  assert.equal(settled.taskId, 'today');
});

test('untimed session can be ended without a countdown', () => {
  const started = startSession('today', 1_000, null);
  assert.equal(settleSession(started, 20_000).status, 'running');
  const ended = finishSession(started, 21_000);
  assert.equal(ended.elapsedMs, 20_000);
  assert.equal(ended.status, 'finished');
});

test('loads old tasks, groups and projects without new focus fields', () => {
  const old = { tasks: [{ id: 'a', title: 'Existing task' }], groups: [{ id: 'g', name: 'Work' }], projects: [{ id: 'p', name: 'Plan' }] };
  const migrated = normalizeState(old);
  assert.deepEqual(migrated.tasks, old.tasks);
  assert.deepEqual(migrated.groups, old.groups);
  assert.deepEqual(migrated.projects, old.projects);
  assert.deepEqual(migrated.focus, { selectedTaskId: null, session: null });
});
