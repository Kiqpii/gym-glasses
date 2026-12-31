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

// Plays pictures with several things. Each is [label, score, x]. Returns every screen and what pressing shows.
async function look(pictures, everyMs = 200) {
  mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  try {
    let shapes = [];
    let onFrame;
    let press;
    let found = [];
    const nothing = () => {};
    app({
      display: { clear() { shapes = []; }, textBox: (text) => shapes.push(text), show: nothing },
      button: { onSingle(fn) { press = fn; }, onDouble: nothing, onLong: nothing },
      camera: { onFrame(fn) { onFrame = fn; } },
      ai: { detectObjects: async () => found },
      speaker: { speak: nothing },
      timers: { every: nothing },
    });
    const screens = [];
    for (const things of pictures) {
      mock.timers.tick(everyMs);
      found = things.map(([label, score, x]) => ({ label, score, x, y: 0.4, width: 0.2, height: 0.2 }));
      await onFrame({});
      screens.push(shapes.join(' | '));
    }
    press();
    return { screens, last: screens.at(-1), next: shapes.join(' | ') };
  } finally { mock.timers.reset(); }
}
const times = (n, picture) => Array(n).fill(picture);

test('one thing that gets two names is one thing, with the name it gets most', async () => {
  const cup = [['cup', 0.6, 0.4]];
  const bowl = [['bowl', 0.6, 0.41]];
  const { last } = await look([bowl, bowl, cup, cup, cup, bowl, cup, cup]);
  assert.equal(last, 'cup | in view now | in the middle | 1 of 1');
});

test('two things next to each other stay two things', async () => {
  const { last, next } = await look(times(4, [['cup', 0.6, 0.1], ['bowl', 0.6, 0.4]]));
  assert.match(last, /cup \| in view now \| on the left \| 1 of 2/);
  assert.match(next, /bowl \| in view now \| in the middle \| 2 of 2/);
});

test('another thing in the same part of the view, later, is a new thing', async () => {
  const { last, next } = await look([...times(3, [['tv', 0.8, 0.4]]), ...times(20, []), ...times(3, [['clock', 0.8, 0.4]])]);
  assert.match(last, /tv \| 5 s ago .* 1 of 2/);
  assert.match(next, /clock \| in view now/);
});

test('one wrong name does not move a thing that was seen elsewhere', async () => {
  const { last } = await look([...times(3, [['bowl', 0.8, 0.0]]), ...times(20, []), ...times(5, [['cup', 0.8, 0.7]]), [['bowl', 0.5, 0.7]], ...times(2, [['cup', 0.8, 0.7]])]);
  assert.match(last, /bowl \| \d s ago \| on the left \| 1 of 2/);
});

test('a weak hit counts only where the thing already was', async () => {
  assert.match((await look([...times(3, [['cup', 0.6, 0.4]]), ...times(15, [['cup', 0.38, 0.4]])])).last, /cup \| in view now/);
  assert.equal((await look(times(5, [['cup', 0.38, 0.4]]))).last, 'Look around');
  assert.equal((await look([[['cup', 0.5, 0.4]], ...times(5, [['cup', 0.38, 0.4]])])).last, 'Look around'); // seen well only once
});

test('a thing that comes back keeps its place in the list', async () => {
  // The bed comes back in another part of the view, first under a wrong name.
  const { last } = await look([...times(4, [['bed', 0.8, 0.4], ['chair', 0.8, 0.0]]), ...times(20, []), [['couch', 0.5, 0.7]], ...times(4, [['bed', 0.8, 0.7]])]);
  assert.equal(last, 'bed | in view now | on the right | 1 of 2');
});

test('boxes that overlap by half: one thing if the names take turns, two if both are found', async () => {
  const bowl = ['bowl', 0.6, 0.40];
  const cup = ['cup', 0.6, 0.47];
  assert.match((await look([[bowl], [bowl], ...times(5, [cup])])).last, /cup .* 1 of 1/);
  assert.match((await look([...times(5, [bowl, cup])])).last, /bowl .* 1 of 2/);
});
