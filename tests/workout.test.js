import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startSession, press, undo, nextExercise, finish, tick, restLeftMs, summarize, REST_END_GRACE_MS,
} from '../js/core/workout.js';
import { screenLines } from '../js/core/screen.js';
import { createStorage } from '../js/storage.js';

const T0 = 1_700_000_000_000;
const SEC = 1000;
const workout = {
  name: 'Test day',
  exercises: [
    { name: 'Squat', sets: 2, reps: 8, rest: 90 },
    { name: 'Row', sets: 1, reps: 12, rest: 60 },
  ],
};
const start = () => startSession(workout, T0);
const withRest = (rest) => startSession({ name: 'W', exercises: [{ name: 'Squat', sets: 2, reps: 8, rest }] }, T0);
const texts = (session, now) => screenLines(session, now).map((line) => line.text);

/** What the user is looking at, without the undo bookkeeping. */
function position({ phase, exIndex, setsDone, finishedAt }) {
  return { phase, exIndex, setsDone, finishedAt };
}

/** On the last exercise, one set left to do. */
function onLastExercise() {
  return nextExercise(start(), T0 + SEC);
}

/** Saves the session, then loads it in a "new page" that shares only the store. */
function refresh(session) {
  const items = new Map();
  const store = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key),
  };
  createStorage(store).saveActive(session);
  return createStorage(store).loadActive();
}

// --- Single press ---

test('a workout starts on the first set of the first exercise', () => {
  assert.deepEqual(position(start()), { phase: 'work', exIndex: 0, setsDone: [0, 0], finishedAt: null });
  assert.deepEqual(texts(start(), T0), ['Squat', 'Set 1/2', '8 reps', 'GO']);
});

test('a workout without exercises cannot start', () => {
  assert.throws(() => startSession({ name: 'Empty', exercises: [] }, T0), /at least one exercise/);
});

test('single press finishes the set and starts the rest', () => {
  const s = press(start(), T0);
  assert.equal(s.phase, 'rest');
  assert.deepEqual(s.setsDone, [1, 0]);
  assert.equal(s.restEndsAt, T0 + 90 * SEC);
  assert.deepEqual(texts(s, T0 + 10 * SEC), ['Squat', 'Next: set 2/2', '8 reps', '1:20']);
});

test('single press during rest skips the rest without counting a set', () => {
  const s = press(press(start(), T0), T0 + 5 * SEC);
  assert.deepEqual(position(s), { phase: 'work', exIndex: 0, setsDone: [1, 0], finishedAt: null });
  assert.equal(restLeftMs(s, T0 + 5 * SEC), 0);
});

test('a set can be finished straight after skipping a rest', () => {
  const skipped = press(press(start(), T0), T0 + 5 * SEC);
  assert.deepEqual(press(skipped, T0 + 5 * SEC + 1).setsDone, [2, 0]);
});

test('the last set of an exercise rests with the next exercise on screen', () => {
  let s = press(press(start(), T0), T0 + SEC);
  s = press(s, T0 + 2 * SEC);
  assert.deepEqual(position(s), { phase: 'rest', exIndex: 1, setsDone: [2, 0], finishedAt: null });
  assert.equal(texts(s, T0 + 2 * SEC)[0], 'Row');
});

test('zero seconds of rest goes straight to the next set', () => {
  const s = press(withRest(0), T0);
  assert.equal(s.phase, 'work');
  assert.deepEqual(s.setsDone, [1]);
  assert.equal(press(s, T0 + 1).phase, 'done');
});

// --- Long press ---

test('long press goes to the next exercise', () => {
  assert.deepEqual(position(onLastExercise()), { phase: 'work', exIndex: 1, setsDone: [0, 0], finishedAt: null });
});

test('long press during rest ends the rest and goes to the next exercise', () => {
  const s = nextExercise(press(start(), T0), T0 + SEC);
  assert.deepEqual(position(s), { phase: 'work', exIndex: 1, setsDone: [1, 0], finishedAt: null });
  assert.equal(s.restEndsAt, null);
});

// --- Finishing ---

test('the last set of the last exercise finishes the workout without a rest', () => {
  const s = press(onLastExercise(), T0 + 60 * SEC);
  assert.deepEqual(position(s), { phase: 'done', exIndex: 1, setsDone: [0, 1], finishedAt: T0 + 60 * SEC });
  assert.equal(s.restEndsAt, null);
});

test('long press on the last exercise finishes the workout', () => {
  const s = nextExercise(onLastExercise(), T0 + 60 * SEC);
  assert.deepEqual(position(s), { phase: 'done', exIndex: 1, setsDone: [0, 0], finishedAt: T0 + 60 * SEC });
});

test('single and long press do nothing once the workout is finished', () => {
  const s = finish(start(), T0);
  assert.equal(press(s, T0 + SEC), s);
  assert.equal(nextExercise(s, T0 + SEC), s);
  assert.equal(finish(s, T0 + SEC), s);
});

// --- Undo ---

test('undo takes back a finished set', () => {
  const before = start();
  const s = undo(press(before, T0), T0 + SEC);
  assert.deepEqual(position(s), position(before));
  assert.equal(s.restEndsAt, null);
});

test('undo takes back the set even after its rest ran out', () => {
  const rested = tick(press(start(), T0), T0 + 90 * SEC);
  assert.deepEqual(position(undo(rested, T0 + 95 * SEC)), position(start()));
});

test('undoing a skipped rest continues with the time that was left', () => {
  const skipped = press(press(start(), T0), T0 + 30 * SEC);
  const s = undo(skipped, T0 + 100 * SEC);
  assert.equal(s.phase, 'rest');
  assert.deepEqual(s.setsDone, [1, 0]);
  assert.equal(restLeftMs(s, T0 + 100 * SEC), 60 * SEC);
  assert.equal(tick(s, T0 + 160 * SEC).phase, 'work');
});

test('undo takes back a change of exercise', () => {
  assert.deepEqual(position(undo(onLastExercise(), T0 + 2 * SEC)), position(start()));
});

test('undo reopens a finished workout', () => {
  const before = onLastExercise();
  for (const finished of [press(before, T0 + 9 * SEC), nextExercise(before, T0 + 9 * SEC)]) {
    assert.deepEqual(position(undo(finished, T0 + 10 * SEC)), position(before));
  }
});

test('undo at the start does nothing', () => {
  const s = start();
  assert.equal(undo(s, T0), s);
});

test('repeated undo walks all the way back to the start', () => {
  let s = press(start(), T0);
  s = press(s, T0 + SEC);
  s = press(s, T0 + 2 * SEC);
  s = nextExercise(s, T0 + 3 * SEC);
  for (let i = 0; i < 4; i++) s = undo(s, T0 + 4 * SEC);
  assert.deepEqual(s, start());
});

// --- Rest timer ---

test('rest lasts exactly until its end time', () => {
  const s = press(start(), T0);
  assert.equal(tick(s, T0 + 90 * SEC - 1), s);
  assert.equal(tick(s, T0 + 90 * SEC).phase, 'work');
});

test('rest is over after one tick when the phone was locked for an hour', () => {
  const s = press(start(), T0);
  const later = T0 + 3600 * SEC;
  assert.equal(restLeftMs(s, later), 0);
  assert.deepEqual(position(tick(s, later)), { phase: 'work', exIndex: 0, setsDone: [1, 0], finishedAt: null });
});

test('a press just after the rest runs out is ignored, a later one counts', () => {
  const end = T0 + 90 * SEC;
  const s = tick(press(start(), T0), end);
  assert.equal(press(s, end - 50), s, 'pressed before the end, reported after it');
  assert.equal(press(s, end + REST_END_GRACE_MS - 1), s);
  assert.deepEqual(press(s, end + REST_END_GRACE_MS).setsDone, [2, 0]);
});

// --- Refresh ---

test('refresh between sets continues on the same set, with undo intact', () => {
  const s = press(press(start(), T0), T0 + SEC);
  const loaded = refresh(s);
  assert.deepEqual(loaded, s);
  assert.equal(undo(loaded, T0 + 2 * SEC).phase, 'rest');
});

test('refresh during rest keeps the countdown correct', () => {
  const loaded = refresh(press(start(), T0));
  assert.equal(restLeftMs(loaded, T0 + 40 * SEC), 50 * SEC);
  assert.equal(tick(loaded, T0 + 40 * SEC), loaded);
});

test('rest that ran out while the app was closed is over on return', () => {
  const back = T0 + 600 * SEC;
  const s = tick(refresh(press(start(), T0)), back);
  assert.equal(s.phase, 'work');
  assert.deepEqual(press(s, back + SEC).setsDone, [2, 0]);
});

// --- Summary ---

test('summary has the totals of the workout', () => {
  let s = press(start(), T0); // 1 of 2 squats
  s = nextExercise(s, T0 + 60 * SEC);
  s = press(s, T0 + 300 * SEC);
  assert.deepEqual(summarize(s), {
    id: s.id,
    name: 'Test day',
    date: T0,
    durationMs: 300 * SEC,
    setsDone: 2,
    setsPlanned: 3,
    exercises: [
      { name: 'Squat', reps: 8, setsDone: 1, setsPlanned: 2 },
      { name: 'Row', reps: 12, setsDone: 1, setsPlanned: 1 },
    ],
  });
  assert.deepEqual(texts(s, T0), ['DONE!', '2/3 sets', '5 min', '2 exercises']);
});

test('long press while resting between exercises goes to the upcoming one, not past it', () => {
  let s = press(start(), T0);
  s = press(s, T0 + SEC);
  s = press(s, T0 + 2 * SEC); // last squat set, now resting before Row
  assert.equal(s.phase, 'rest');
  s = nextExercise(s, T0 + 3 * SEC);
  assert.deepEqual([s.phase, s.exIndex], ['work', 1]);
  assert.equal(nextExercise(s, T0 + 4 * SEC).phase, 'done');
});

test('durations just under a minute never read as 60 seconds', () => {
  const s = finish(press(start(), T0), T0 + 59_700);
  assert.ok(texts(s, T0 + 59_700).includes('59 sec'));
});

test('a weight shows on the glasses and in the summary', () => {
  let s = startSession({ name: 'W', exercises: [{ name: 'Squat', sets: 1, reps: 8, rest: 60, load: '62.5 kg' }] }, 0);
  assert.equal(screenLines(s, 0)[2].text, '8 × 62.5 kg');
  s = press(s, 1000);
  assert.equal(summarize(s).exercises[0].load, '62.5 kg');
});
