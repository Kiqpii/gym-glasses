// Shot Check compares a picture with the sharpest one of the last seconds, so a
// soft camera is not blamed, and a turn of the head still is.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import app from '../apps/shot-check/app.js';

const W = 160;
const H = 120;
/** Random stripes and blocks, smeared sideways over `smear` and softened over `soft` pixels. */
function picture({ smear = 1, soft = 1 }) {
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let grey = new Float64Array(W * H);
  const blocks = Array.from({ length: (W / 8) * (H / 8) }, () => 60 + 150 * random());
  for (let i = 0; i < grey.length; i += 1) grey[i] = blocks[Math.floor(Math.floor(i / W) / 8) * (W / 8) + Math.floor((i % W) / 8)];
  const blur = (size, step) => { grey = grey.map((_, i) => { let sum = 0; for (let k = 0; k < size; k += 1) sum += grey[Math.min(grey.length - 1, i + k * step)]; return sum / size; }); };
  blur(smear, 1); blur(soft, 1); blur(soft, W);
  const data = new Uint8ClampedArray(W * H * 4);
  grey.forEach((value, i) => data.fill(value, i * 4, i * 4 + 3));
  return { pixels: () => ({ data, width: W, height: H }) };
}

/** Shows `before` for two seconds, presses while `now` is in view. */
async function press(before, now) {
  mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  try {
    let shapes = [];
    let onFrame;
    let shoot;
    const nothing = () => {};
    app({
      display: { clear() { shapes = []; }, textBox: (text) => shapes.push(text), show: nothing },
      button: { onSingle(fn) { shoot = fn; }, onDouble: nothing, onLong: nothing },
      camera: { onFrame(fn) { onFrame = fn; }, capture: async () => picture(now) },
      log: nothing,
    });
    if (before) for (let i = 0; i < 10; i += 1) { mock.timers.tick(200); await onFrame(picture(before)); }
    await shoot();
    return `${shapes[0]} ${shapes[1]}`;
  } finally { mock.timers.reset(); }
}

const SHARP = {};
const SOFT = { soft: 5 }; // as sharp as a cheap camera gets

test('sharp stays sharp', async () => assert.equal(await press(SHARP, SHARP), 'KEEP Sharp and clear'));
test('a soft camera that is held still is not blamed', async () => assert.equal(await press(SOFT, SOFT), 'KEEP Sharp and clear'));
test('a turn of the head is noticed', async () => assert.equal(await press(SHARP, { smear: 6 }), 'RETAKE Blurred'));
test('a strongly blurred picture is never fine, also after others like it', async () => assert.equal(await press({ soft: 12 }, { soft: 12 }), 'RETAKE Blurred'));
test('without earlier pictures the fixed limit counts', async () => {
  assert.equal(await press(null, SHARP), 'KEEP Sharp and clear');
  assert.equal(await press(null, { soft: 12 }), 'RETAKE Blurred');
});
