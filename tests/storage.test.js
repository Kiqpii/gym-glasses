import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStorage, sampleWorkout, toBackup, fromBackup, mergeData, clampNumber, cleanExercise, cleanWeight, loadText, LIMITS,
} from '../js/storage.js';

const DATA_KEY = 'glasses-gym:data';
const ACTIVE_KEY = 'glasses-gym:active';

function fakeStore(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key),
  };
}

const pastWorkout = (id, date) => ({
  id, date, name: 'Leg day', durationMs: 60000, setsDone: 2, setsPlanned: 3,
  exercises: [{ name: 'Squat', reps: 8, setsDone: 2, setsPlanned: 3 }],
});
const data = () => ({ workouts: [sampleWorkout()], history: [pastWorkout('h1', 1000)] });

test('first run gives the sample workout and empty history', () => {
  const storage = createStorage(fakeStore());
  assert.deepEqual(storage.loadData(), { workouts: [sampleWorkout()], history: [] });
  assert.equal(storage.loadActive(), null);
});

test('saved data is loaded again', () => {
  const store = fakeStore();
  createStorage(store).saveData(data());
  assert.deepEqual(createStorage(store).loadData(), data());
});

test('the sample workout stays away once the user has deleted it', () => {
  const storage = createStorage(fakeStore());
  storage.saveData({ workouts: [], history: [] });
  assert.deepEqual(storage.loadData().workouts, []);
});

test('damaged data falls back to the sample and keeps a copy', () => {
  const store = fakeStore({ [DATA_KEY]: '{"workouts": [' });
  assert.deepEqual(createStorage(store).loadData().workouts, [sampleWorkout()]);
  assert.equal(store.getItem(`${DATA_KEY}:damaged`), '{"workouts": [');
});

test('a damaged unfinished workout is ignored', () => {
  for (const raw of ['oops', 'null', '{}', '{"phase":"rest","exercises":[],"exIndex":0}']) {
    assert.equal(createStorage(fakeStore({ [ACTIVE_KEY]: raw })).loadActive(), null, raw);
  }
});

test('a backup file restores the same data', () => {
  assert.deepEqual(fromBackup(toBackup(data(), 5000)), data());
});

test('files that are not a backup are rejected with a readable message', () => {
  const backup = JSON.parse(toBackup(data(), 5000));
  const file = (changes) => JSON.stringify({ ...backup, ...changes });
  assert.throws(() => fromBackup('not json'), /not valid JSON/);
  assert.throws(() => fromBackup('null'), /not a Glasses Gym backup/);
  assert.throws(() => fromBackup(file({ type: 'other' })), /not a Glasses Gym backup/);
  assert.throws(() => fromBackup(file({ workouts: 'x' })), /not a Glasses Gym backup/);
  assert.throws(() => fromBackup(file({ history: undefined })), /not a Glasses Gym backup/);
  assert.throws(() => fromBackup(file({ version: 2 })), /newer version/);
});

test('bad entries inside a backup are repaired or dropped', () => {
  const backup = { ...JSON.parse(toBackup(data(), 5000)) };
  backup.workouts = [null, { name: '  ', exercises: [{ name: 'Squat', sets: 999 }] }];
  backup.history = [{ name: 'No date' }, pastWorkout('h1', 1000)];
  const { workouts, history } = fromBackup(JSON.stringify(backup));
  assert.equal(workouts.length, 1);
  assert.equal(workouts[0].name, 'Workout');
  assert.ok(workouts[0].id);
  assert.equal(workouts[0].exercises[0].sets, LIMITS.sets.max);
  assert.deepEqual(history, [pastWorkout('h1', 1000)]);
});

test('merging keeps both sides, lets the backup win, and sorts history newest first', () => {
  const current = {
    workouts: [{ id: 'a', name: 'Old A' }, { id: 'b', name: 'B' }],
    history: [pastWorkout('h2', 2000), pastWorkout('h1', 1000)],
  };
  const incoming = {
    workouts: [{ id: 'a', name: 'New A' }, { id: 'c', name: 'C' }],
    history: [pastWorkout('h3', 3000), pastWorkout('h1', 1000)],
  };
  const merged = mergeData(current, incoming);
  assert.deepEqual(merged.workouts.map((w) => w.name), ['New A', 'B', 'C']);
  assert.deepEqual(merged.history.map((h) => h.id), ['h3', 'h2', 'h1']);
});

test('numbers are rounded and kept within their limits', () => {
  const limits = { min: 1, max: 20 };
  assert.equal(clampNumber('7', limits), 7);
  assert.equal(clampNumber(2.6, limits), 3);
  assert.equal(clampNumber(-5, limits), 1);
  assert.equal(clampNumber(500, limits), 20);
  for (const empty of ['', null, undefined, 'abc', Infinity]) assert.equal(clampNumber(empty, limits, 3), 3);
});

test('an exercise with bad values becomes usable', () => {
  const { id, ...rest } = cleanExercise({ name: 'x'.repeat(100), sets: 0, reps: 'many', rest: 0 });
  assert.ok(id);
  assert.deepEqual(rest, { name: 'x'.repeat(LIMITS.name), sets: 1, reps: 10, rest: 0 });
});

test('weights are optional, take a comma, and go in quarter steps', () => {
  assert.equal(cleanWeight('62,5'), 62.5);
  assert.equal(cleanWeight('20.3'), 20.25);
  assert.equal(cleanWeight(5000), LIMITS.weight.max);
  for (const none of ['', null, undefined, 'heavy', -5, 0]) assert.equal(cleanWeight(none), 0);
  assert.equal('weight' in cleanExercise({ name: 'Plank' }), false);
  assert.equal(cleanExercise({ name: 'Squat', weight: 60 }).weight, 60);
  assert.equal(loadText({ weight: 60 }, 'lb'), '60 lb');
  assert.equal(loadText({}), '');
});

test('units and weights survive a backup, and the units on this phone win', () => {
  const mine = { ...data(), units: 'lb' };
  mine.workouts[0].exercises[0].weight = 135;
  mine.history[0].exercises[0].load = '135 lb';
  assert.deepEqual(fromBackup(toBackup(mine, 5000)), mine);
  assert.equal(mergeData({ ...data(), units: 'kg' }, mine).units, 'kg');
  assert.equal(mergeData(data(), mine).units, 'lb');
  assert.equal('units' in fromBackup(toBackup({ ...data(), units: 'stone' }, 5000)), false);
});
