// Say Again asks for the end of a sentence when a steady noise drowned it.
import assert from 'node:assert/strict';
import test from 'node:test';
import app from '../apps/say-again/app.js';

const quiet = (pieces) => Array(pieces).fill(0.008);
const VOICE = [0.08, 0.11, 0.07, 0.15, 0.12, 0.08, 0.06, 0.09, 0.05, 0.07, 0.04, 0.06];
const horn = (pieces) => Array(pieces).fill(0.16);

/** Plays sound before and after a sentence arrives. Gives back the question on the display. */
async function ask(before, text, after = []) {
  const on = {};
  let shown = [];
  const nothing = () => {};
  const listen = (name) => (fn) => { on[name] = fn; };
  app({
    display: { clear() { shown = []; }, textBox: (t) => shown.push(t), show: nothing },
    button: { onSingle: listen('single'), onDouble: listen('double'), onLong: listen('long') },
    speech: { onText: listen('text') }, microphone: { onAudio: listen('audio') }, speaker: { speak: async () => {} },
  });
  for (const loudness of before) on.audio({ loudness });
  on.text(text);
  for (const loudness of after) on.audio({ loudness });
  return shown[1];
}
const END = /What came after that/;
const SAID = 'The boat leaves in the morning.';

test('a horn right after the words hides the end', async () => {
  assert.match(await ask([...quiet(20), ...VOICE], SAID, [...quiet(3), ...horn(9)]), END); // the words come first
  assert.match(await ask([...quiet(20), ...VOICE, ...quiet(2), ...horn(20), ...quiet(20)], SAID), END); // the words come late, as on real glasses
});
test('no question about the end without a noise there', async () => {
  const fine = /Did you say/;
  assert.match(await ask([...quiet(20), ...VOICE], SAID, quiet(20)), fine);
  assert.match(await ask([...horn(20), ...quiet(4), ...VOICE], SAID, quiet(20)), fine); // the noise was before the words
  assert.match(await ask([...quiet(20), ...VOICE], SAID, [...quiet(10), ...horn(20)]), fine); // a second later: a new noise
  assert.match(await ask([...quiet(20), ...VOICE], SAID, [...VOICE, ...VOICE]), fine); // somebody else talks on
  assert.match(await ask(Array(40).fill(0.1), SAID, Array(20).fill(0.1)), fine); // the same noise all the time
});
