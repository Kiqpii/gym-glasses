import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateMinutes, thisWeek, lastMonth } from '../js/core/stats.js';
import { TEMPLATES } from '../js/templates.js';
import { cleanExercise } from '../js/storage.js';

test('the estimated time counts sets and rests, but not a rest after the last set', () => {
  assert.equal(estimateMinutes({ exercises: [{ sets: 3, rest: 80 }] }), Math.round((3 * 120 - 80) / 60));
  assert.equal(estimateMinutes({ exercises: [] }), 1);
});

test('the week starts on Monday and marks the days with a workout', () => {
  const at = (day, hour = 12) => new Date(2026, 11, day, hour).getTime();
  const week = thisWeek([{ date: at(28, 0) }, { date: at(30, 23) }, { date: at(27) }], at(31));
  assert.equal(week[0].date.getDate(), 28);
  assert.equal(week[6].date.getDate(), 3);
  assert.deepEqual(week.map((d) => d.trained), [true, false, true, false, false, false, false]);
  assert.deepEqual(week.findIndex((d) => d.isToday), 3);
  assert.equal(thisWeek([], new Date(2027, 0, 3, 23, 59).getTime())[0].date.getDate(), 28); // Sunday
});

test('totals leave out workouts older than 30 days', () => {
  const day = 24 * 3600 * 1000;
  const now = 100 * day;
  const history = [1, 29, 31].map((ago) => ({ date: now - ago * day, setsDone: 5, durationMs: 1000 }));
  assert.deepEqual(lastMonth(history, now), { workouts: 2, sets: 10, durationMs: 2000 });
});

test('every template is a valid workout', () => {
  for (const { name, exercises } of TEMPLATES) {
    assert.ok(name && exercises.length);
    for (const x of exercises) { const { id, ...clean } = cleanExercise(x); assert.deepEqual(clean, x); }
  }
});
