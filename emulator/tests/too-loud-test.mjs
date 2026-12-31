// Too Loud must not change its mind every few seconds when the noise is close
// to a limit, and must still notice a real change at once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import app from '../apps/too-loud/app.js';

/** Plays loudness values, 10 a second. Returns the big word after every half second. */
async function play(levels, atEnd = () => {}) {
  let shapes = [];
  let hear;
  let tick;
  let learn;
  const nothing = () => {};
  await app({
    display: { clear() { shapes = []; }, textBox: (text) => shapes.push(text), rect: nothing, line: nothing, show: nothing },
    button: { onSingle: nothing, onDouble(fn) { learn = fn; }, onLong: nothing },
    microphone: { onAudio(fn) { hear = fn; } },
    speaker: { speak: nothing },
    storage: { get: async (key, other) => other, set: nothing },
    timers: { every(ms, fn) { tick = fn; }, after: () => nothing },
  });
  const words = [];
  levels.forEach((loudness, i) => {
    hear({ loudness });
    if (i % 5 === 4) { tick(); words.push(shapes[0]); }
  });
  atEnd(learn, () => shapes[0]);
  return words.filter((word) => word !== 'Listening...');
}
const steady = (level, seconds) => Array(seconds * 10).fill(level);
const changes = (words) => words.filter((word, i) => i && word !== words[i - 1]).length;

test('noise that wanders around the limit gives one steady answer', async () => {
  const levels = Array.from({ length: 6 }, () => [...steady(0.019, 5), ...steady(0.0215, 4.5)]).flat();
  assert.equal(changes(await play(levels)), 0);
});

test('noise that settles just above the limit is still reported', async () => {
  const words = await play([...steady(0.018, 6), ...steady(0.022, 10)]);
  assert.equal(words[0], 'GOOD');
  assert.equal(words.at(-1), 'MOVE CLOSER');
  assert.equal(changes(words), 1);
});

test('a clear change shows at once', async () => {
  const words = await play([...steady(0.005, 6), ...steady(0.1, 4)]);
  assert.equal(words.at(-1), 'TOO LOUD');
  const back = await play([...steady(0.1, 6), ...steady(0.005, 1.5)]);
  assert.equal(back.at(-1), 'GOOD');
});

test('teaching the app a place answers at once', async () => {
  await play(steady(0.022, 6), (learn, word) => { assert.equal(word(), 'MOVE CLOSER'); learn(); assert.equal(word(), 'GOOD'); });
});
