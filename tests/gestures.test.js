import test from 'node:test';
import assert from 'node:assert/strict';
import { createGestures, LONG_PRESS_MS, DOUBLE_PRESS_GAP_MS } from '../js/input/gestures.js';

const START = 1000;

/** Time only moves when a test says so. */
function fakeClock() {
  let now = START;
  let lastId = 0;
  const timers = new Map();
  return {
    now: () => now,
    set(fn, ms) {
      timers.set(++lastId, { fn, due: now + ms });
      return lastId;
    },
    clear: (id) => timers.delete(id),
    advance(ms) {
      const end = now + ms;
      for (;;) {
        const [next] = [...timers].filter(([, t]) => t.due <= end).sort((a, b) => a[1].due - b[1].due);
        if (!next) break;
        const [id, { fn, due }] = next;
        timers.delete(id);
        now = Math.max(now, due);
        fn();
      }
      now = end;
    },
    /** Time passes but timers do not run, as when the browser is busy. */
    stall(ms) { now += ms; },
  };
}

function setup() {
  const clock = fakeClock();
  const events = [];
  const button = createGestures({
    onSingle: (at) => events.push(['single', at]),
    onDouble: (at) => events.push(['double', at]),
    onLong: (at) => events.push(['long', at]),
  }, clock);
  const tap = (ms = 80) => {
    button.down();
    clock.advance(ms);
    button.up();
  };
  return { clock, events, button, tap };
}

test('a tap is a single press, reported after the double-press gap with its true time', () => {
  const { clock, events, tap } = setup();
  tap();
  clock.advance(DOUBLE_PRESS_GAP_MS - 1);
  assert.deepEqual(events, []);
  clock.advance(1);
  assert.deepEqual(events, [['single', START]]);
});

test('two quick taps are one double press and no single press', () => {
  const { clock, events, tap } = setup();
  tap();
  clock.advance(100);
  tap();
  clock.advance(5000);
  assert.deepEqual(events, [['double', START + 180]]);
});

test('two slow taps are two single presses', () => {
  const { clock, events, tap } = setup();
  tap();
  clock.advance(DOUBLE_PRESS_GAP_MS);
  tap();
  clock.advance(DOUBLE_PRESS_GAP_MS);
  assert.deepEqual(events, [['single', START], ['single', START + 80 + DOUBLE_PRESS_GAP_MS]]);
});

test('holding is a long press, reported while still held and only once', () => {
  const { clock, events, button } = setup();
  button.down();
  clock.advance(LONG_PRESS_MS - 1);
  assert.deepEqual(events, []);
  clock.advance(1);
  assert.deepEqual(events, [['long', START]]);
  clock.advance(2000);
  button.up();
  clock.advance(2000);
  assert.equal(events.length, 1);
});

test('a hold still counts as long when the timer is late', () => {
  const { clock, events, button } = setup();
  button.down();
  clock.stall(LONG_PRESS_MS + 100);
  button.up();
  clock.advance(5000);
  assert.deepEqual(events, [['long', START]]);
});

test('a cancelled press does nothing, and the next tap works', () => {
  const { clock, events, button, tap } = setup();
  button.down();
  clock.advance(100);
  button.cancel();
  button.up();
  clock.advance(5000);
  assert.deepEqual(events, []);
  tap();
  clock.advance(DOUBLE_PRESS_GAP_MS);
  assert.deepEqual(events, [['single', START + 5100]]);
});

test('a single press whose timer froze (phone locked) does not become a double press', () => {
  const { clock, events, tap } = setup();
  tap();
  clock.stall(60_000);
  tap();
  clock.advance(DOUBLE_PRESS_GAP_MS);
  assert.deepEqual(events, [['single', START], ['single', START + 80 + 60_000]]);
});
