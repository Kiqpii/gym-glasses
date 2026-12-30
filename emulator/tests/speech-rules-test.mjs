// Tests the pure rules of speech recognition: node emulator/tests/speech-rules-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { speechParts, toChunks, toSentences, createLoopFilter, createLiveCutter, VAD_FRAME, RATE, MAX_CHUNK } from '../js/speech/segments.js';
import { isInvented } from '../js/speech/recognize.js';
import { createTimeline } from '../js/speech/timeline.js';
import { guessLanguage } from '../js/speech/language.js';
import { asSubtitles, asText } from '../js/speech/panel.js';

const FRAME = VAD_FRAME / RATE;
/** [[seconds, probability], ...] -> one number per frame */
const voice = (...parts) => parts.flatMap(([seconds, p]) => Array(Math.round(seconds / FRAME)).fill(p));
const near = (a, b, by = 0.06) => assert(Math.abs(a - b) < by, `${a} is not about ${b}`);
const words = (text, { start = 0, each = 0.4 } = {}) => text.split(' ').map((w, i) => ({ text: w, start: start + i * each, end: start + (i + 1) * each - 0.05 }));

test('finds where somebody talks, with a little room around it', () => {
  const parts = speechParts(voice([2, 0.01], [3, 0.9], [2, 0.02]), 7);
  assert.equal(parts.length, 1);
  near(parts[0].start, 1.4); near(parts[0].end, 5.6); // 0.6 seconds of room
});
test('a click is not speech, a short word is', () => {
  assert.equal(speechParts(voice([1, 0], [0.1, 0.9], [1, 0]), 2.1).length, 0);
  assert.equal(speechParts(voice([1, 0], [0.3, 0.9], [1, 0]), 2.3).length, 1);
});
test('nothing is heard in silence', () => assert.deepEqual(toChunks(speechParts(voice([5, 0.1]), 5), voice([5, 0.1])), []));
test('short pauses stay together, long ones do not', () => {
  const p = voice([2, 0.9], [1, 0], [2, 0.9], [4, 0], [2, 0.9]);
  assert.equal(toChunks(speechParts(p, p.length * FRAME), p).length, 2);
});
test('a long speech is cut at a quiet moment, without gaps or overlap', () => {
  const p = voice([20, 0.9], [0.2, 0.4], [30, 0.9]);
  const chunks = toChunks(speechParts(p, p.length * FRAME), p);
  near(chunks[0].end, 20.1, 0.15);
  chunks.forEach((c, i) => { assert(c.end - c.start <= MAX_CHUNK + 0.01); if (i) assert.equal(c.start, chunks[i - 1].end); });
});
test('sentences end at full stops, not at "Dr." or 3.5', () => {
  assert.deepEqual(toSentences(words('Dr. Smith is here. It is 3.5 miles.')).map((s) => s.text), ['Dr. Smith is here.', 'It is 3.5 miles.']);
});
test('a long pause ends a sentence too', () => {
  assert.deepEqual(toSentences([...words('go left'), ...words('then stop', { start: 5 })]).map((s) => s.text), ['go left', 'then stop']);
});
test('Arabic question marks end a sentence', () => assert.equal(toSentences(words('كيف حالك؟ أنا بخير.')).length, 2));
test('live: an utterance ends after a pause, and very long talk is cut', () => {
  const run = (p) => { const cutter = createLiveCutter(); return p.map((x) => cutter.next(x)).filter(Boolean); };
  const [one, ...rest] = run(voice([1, 0], [2, 0.9], [1, 0]));
  assert.equal(rest.length, 0); near(one.start * FRAME, 1); near(one.end * FRAME, 3);
  assert.equal(run(voice([25, 0.9], [1, 0])).length, 3);
  assert.equal(run(voice([1, 0], [0.1, 0.9], [2, 0])).length, 0);
});
test('text the model made up is dropped', () => {
  assert(isInvented({ text: 'Thank you.', second: '', sure: 0.9 }));
  assert(isInvented({ text: '...', second: 'a', sure: 0.9 }));
  assert(isInvented({ text: 'Thank you.', second: 'thank', sure: 0.2 }));
  assert(!isInvented({ text: 'Thank you.', second: 'thank you', sure: 0.95 }));
});

const LINES = [{ start: 1, end: 2, text: 'a' }, { start: 3, end: 5, text: 'b' }, { start: 6, end: 7, text: 'c' }];
function played() {
  const got = [];
  const timeline = createTimeline((s) => got.push(s.text));
  timeline.set(LINES);
  return { got, timeline };
}
test('each sentence arrives once, when it ends', () => {
  const { got, timeline } = played();
  timeline.from(0);
  timeline.reach(1.9); assert.deepEqual(got, []);
  timeline.reach(2); timeline.reach(2.05); timeline.reach(2); assert.deepEqual(got, ['a']);
  timeline.reach(9); timeline.reach(9); assert.deepEqual(got, ['a', 'b', 'c']);
});
test('after a jump, only what is still to come', () => {
  const { got, timeline } = played();
  timeline.from(3.2); timeline.reach(5.1); assert.deepEqual(got, ['b']);
  timeline.from(4.5); timeline.reach(5.1); assert.deepEqual(got, ['b']); // mostly missed
  timeline.from(0); timeline.reach(2.1); assert.deepEqual(got, ['b', 'a']);
});
test('a word that ends after the last picture still arrives', () => {
  const { got, timeline } = played();
  timeline.from(5.5); timeline.reach(6.9); timeline.finish(6.9); timeline.finish(6.9); assert.deepEqual(got, ['c']);
});
test('guesses the language', () => {
  assert.equal(guessLanguage('Where did you put the keys to the car?'), 'en');
  assert.equal(guessLanguage('Je ne sais pas où est la gare, mais il y a un plan dans le hall.'), 'fr');
  assert.equal(guessLanguage('Nie wiem, gdzie to jest, ale już się zbliża.'), 'pl');
  assert.equal(guessLanguage('أين المحطة من فضلك؟'), 'ar');
  assert.equal(guessLanguage(''), null);
});
test('export', () => {
  assert.equal(asText(LINES.slice(0, 1)), '0:01  a\n');
  assert.equal(asSubtitles([{ start: 3661.5, end: 3663, text: 'x' }]), '1\n01:01:01,500 --> 01:01:03,000\nx\n');
});

test('a sentence that repeats for ever is kept twice, short ones always', () => {
  const said = (text, ...starts) => starts.map((start) => ({ text, start }));
  assert.equal(said('She told me the same thing.', 0, 5, 10, 15, 20).filter(createLoopFilter()).length, 2);
  assert.equal(said('Mind the gap, please, everyone.', 0, 50, 100, 150).filter(createLoopFilter()).length, 4);
  assert.equal(said('Yes, of course.', 0, 1, 2, 3).filter(createLoopFilter()).length, 4);
});
