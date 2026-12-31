// The gym app of the glasses must follow the same rules as the phone app.
//   node --test emulator/tests/glasses-gym-test.mjs
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import app from '../apps/glasses-gym/app.js';
import { startSession, press, undo, nextExercise, tick, summarize } from '../../js/core/workout.js';
import { screenLines } from '../../js/core/screen.js';
import { sampleWorkout } from '../../js/storage.js';

const flush = async () => { for (let i = 0; i < 10; i += 1) await null; };
async function start(saved = {}) {
  const on = {};
  const g = { shown: [], said: [], saved };
  let parts = [];
  const listen = (name) => (fn) => { on[name] = fn; };
  await app({
    display: { clear() { parts = []; }, textBox: (t) => parts.push(t), circle() {}, show() { g.shown = parts; } },
    button: { onSingle: listen('single'), onDouble: listen('double'), onLong: listen('long') },
    speaker: { speak: (t) => g.said.push(t) },
    timers: { every: (ms, f) => setInterval(f, ms) },
    storage: { get: async (k) => (saved[k] ? JSON.parse(saved[k]) : null), set: (k, v) => { saved[k] = JSON.stringify(v); } },
  });
  g.press = (kind) => on[kind]();
  return g;
}
const clocked = (name, run) => test(name, async () => { mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1.7e12 }); try { await run(); } finally { mock.timers.reset(); } });

clocked('300 random workouts look the same on the glasses and on the phone', async () => {
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let finished = 0;
  for (let n = 0; n < 300; n += 1) {
    const g = await start();
    let phone = startSession(sampleWorkout(), Date.now());
    for (let step = 0; step < 60; step += 1) {
      const wait = 250 * Math.floor(random() ** 3 * 400);
      mock.timers.tick(wait);
      phone = tick(phone, Date.now()); // within one check of the glasses
      const r = random();
      const [kind, rule] = r < 0.7 ? ['single', press] : r < 0.85 ? ['double', undo] : ['long', nextExercise];
      if (phone.phase === 'rest' && phone.restEndsAt - Date.now() < 300) continue; // the two look at the clock at other moments
      if (phone.restEndedAt !== null && Date.now() - phone.restEndedAt < 1200) continue;
      g.press(kind);
      phone = rule(phone, Date.now());
      await flush();
      const lines = screenLines(phone, Date.now()).map((l) => l.text);
      if (phone.phase === 'done') {
        finished += 1;
        assert.deepEqual(g.shown.slice(0, 2), lines.slice(0, 2));
        assert.equal(JSON.parse(g.saved.workout).done.reduce((a, b) => a + b), summarize(phone).setsDone);
        break;
      }
      assert.deepEqual(g.shown, lines);
    }
    mock.timers.reset(); mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1.7e12 });
  }
  assert(finished > 100, `${finished} finished`);
});
clocked('a full workout of nine sets', async () => {
  const g = await start();
  for (let i = 0; i < 9; i += 1) { mock.timers.tick(40000); g.press('single'); if (i < 8) mock.timers.tick(95000); }
  assert.deepEqual(g.shown.slice(0, 2), ['DONE!', '9/9 sets']);
  assert.equal(g.said.length, 8); assert.equal(g.said[2], 'Rest is over. Bench press, set 1.');
});
clocked('an unfinished workout survives a restart, also while resting', async () => {
  const saved = {};
  const g = await start(saved); g.press('single'); mock.timers.tick(30000);
  const again = await start(saved); assert.deepEqual(again.shown, ['Squat', 'Next: set 2/3', '8 reps', '1:00']);
  again.press('double'); assert.deepEqual(again.shown, ['Squat', 'Set 1/3', '8 reps', 'GO']);
});
clocked('a press just after the rest ended does not count a set', async () => {
  const g = await start(); g.press('single'); mock.timers.tick(90250); g.press('single'); assert.equal(g.shown[1], 'Set 2/3');
  mock.timers.tick(1000); g.press('single'); assert.equal(g.shown[1], 'Next: set 3/3');
});
clocked('yesterday\'s unfinished workout is not continued', async () => {
  const saved = {}; const g = await start(saved); g.press('single'); mock.timers.tick(20 * 3600e3);
  assert.equal((await start(saved)).shown[1], 'Set 1/3');
});
clocked('after the end, a press starts again', async () => { const g = await start(); g.press('long'); g.press('long'); g.press('long'); assert.equal(g.shown[0], 'DONE!'); g.press('single'); assert.equal(g.shown[1], 'Set 1/3'); });
