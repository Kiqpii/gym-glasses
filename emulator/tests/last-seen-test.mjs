// Last Seen must not say "in view now" about something the newest pictures
// no longer show, and must not flicker when the detector misses it once.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import app from '../apps/last-seen/app.js';

const TV = [{ label: 'tv', score: 0.8, x: 0.4, y: 0.4, width: 0.2, height: 0.2 }];

/** Plays pictures at a fixed speed: 1 = the TV is found in it, 0 = it is not. */
async function play(pictures, everyMs) {
  mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  try {
    let shapes = [];
    let onFrame;
    let found = [];
    const nothing = () => {};
    app({
      display: { clear() { shapes = []; }, textBox: (text) => shapes.push(text), show: nothing },
      button: { onSingle: nothing, onDouble: nothing, onLong: nothing },
      camera: { onFrame(fn) { onFrame = fn; } },
      ai: { detectObjects: async () => found },
      speaker: { speak: nothing },
      timers: { every: nothing },
    });
    const screens = [];
    for (const picture of pictures) {
      mock.timers.tick(everyMs);
      found = picture ? TV : [];
      await onFrame({});
      screens.push(shapes.join(' | '));
    }
    return screens;
  } finally { mock.timers.reset(); }
}

test('after turning away, it soon stops saying "in view now"', async () => {
  const screens = await play([1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0], 200);
  assert.match(screens[2], /in view now/);
  assert.match(screens.at(-1), /tv \| 2 s ago/);
});

test('one or two missed pictures do not count as gone', async () => {
  for (const everyMs of [100, 200, 500, 1000]) {
    const screens = await play([1, 1, 0, 1, 0, 0, 1], everyMs);
    for (const screen of screens.slice(1)) assert.match(screen, /in view now/, `a picture every ${everyMs} ms`);
  }
});

test('a fast camera with a few misses in a row does not flicker', async () => {
  for (const screen of (await play([1, 1, 0, 0, 0, 0, 0, 1], 100)).slice(1)) assert.match(screen, /in view now/);
});

test('with a slow camera it is gone after three pictures without it', async () => {
  const screens = await play([1, 1, 0, 0, 0], 1000);
  assert.match(screens.at(-1), /3 s ago/);
});
