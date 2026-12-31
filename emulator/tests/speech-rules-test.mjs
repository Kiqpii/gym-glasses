// Tests the pure rules of speech recognition: node emulator/tests/speech-rules-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { speechParts, toChunks, toSentences, createLoopFilter, createLiveCutter, loudness, strangers, VAD_FRAME, RATE, MAX_CHUNK } from '../js/speech/segments.js';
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

// A scene of 40 seconds: Ann talks close by from 5 to 9, somebody else says something from 20 to 23.
// around: loudness (dB) of the place. other: how loud the second person is. babble: are there voices all the time?
function scene({ around = -40, ann = -20, other = -35, sure = 0.7, babble = true, seconds = 40 }) {
  const talks = (t) => (t >= 5 && t < 9 ? ann : t >= 20 && t < 23 ? other : null);
  const levels = Array.from({ length: seconds * 10 }, (_, i) => (i % 5 === 0 ? around : talks(i / 10) ?? around + (i % 3)));
  const voices = Array.from({ length: Math.ceil(seconds / FRAME) }, (_, i) => (babble || talks(i * FRAME) !== null ? 0.9 : 0.02));
  const say = (text, start, p) => ({ text, start, end: start + 3, words: words(text, { start }).map((w) => ({ ...w, sure: p })) });
  const sentences = [say('Ann says something to you', 5, 0.95), say('Somebody else says this', 20, sure)];
  return strangers(sentences, levels, voices).map((s) => s.text);
}
test('in a crowd, a sentence that hides in the babble is dropped', () => assert.deepEqual(scene({}), ['Somebody else says this']));
test('a distant voice stays when it stands out, when there are pauses, or when nobody was louder', () => {
  assert.deepEqual(scene({ around: -60 }), []); // 25 dB above the sound around it
  assert.deepEqual(scene({ babble: false }), []);
  assert.deepEqual(scene({ ann: -33 }), []);
});
test('babble that the model was unsure about is dropped without a louder voice', () => {
  assert.deepEqual(scene({ ann: -24, other: -32, sure: 0.4 }), ['Somebody else says this']);
});
test('a faint sentence that comes back almost the same was made up from the babble', () => {
  const levels = Array.from({ length: 400 }, (_, i) => (i % 5 === 0 ? -40 : i >= 50 && i < 90 ? -20 : -36));
  const say = (text, start) => ({ text, start, end: start + 2, words: words(text, { start }).map((w) => ({ ...w, sure: 0.9 })) });
  const all = [say('I lost my keys on the bus', 5), say('He told me the same thing last summer', 12), say('He chanced the same thing last summer', 18), say('Shall we go home now then', 25)];
  assert.deepEqual(strangers(all, levels, Array(1250).fill(0.2)).map((s) => s.start), [12, 18]);
  assert.deepEqual(strangers([say('I lost my keys', 5), say('I lost my keys', 7)], levels, Array(1250).fill(0.2)), []); // said twice, close by
});
test('a very short recording cannot show a crowd', () => {
  const short = [{ start: 1, end: 3, words: [{ sure: 0.1 }] }];
  assert.deepEqual(strangers(short, Array(100).fill(-40), Array(320).fill(0.9)), []);
  assert.deepEqual(strangers([], [], []), []);
});
test('loudness: half as loud is 6 dB less', () => {
  const [a, b, c] = loudness(Float32Array.from({ length: 4800 }, (_, i) => (i < 1600 ? 0.5 : i < 3200 ? 0.25 : 0)));
  near(a, -6.02); near(a - b, 6.02); assert.equal(c, -100);
});
