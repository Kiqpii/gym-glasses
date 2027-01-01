// Sound in, words out. Used by the browser worker and by the measuring script
// in tests/, so that the published numbers are about this code.
import { RATE, VAD_FRAME, MAX_CHUNK, speechParts, toChunks, toSentences, loudness, strangers } from './segments.js?v=fa18d77f';

const LEVEL = 0.06;       // loudness (RMS) the model gets
const MOST_GAIN = 12;     // more would only make noise louder
const NEARBY = 8;          // quarter seconds the gain looks back and ahead
export const UNSURE = 0.7;       // a word below this is marked as uncertain
const INVENTED = 0.45;    // a piece of text below this, on average, is dropped

/** Feeds the voice detector frame by frame: next(samples) -> probability. */
export function createVoiceDetector(vad, { Tensor }) {
  const CONTEXT = 64; // the model also wants the end of the frame before
  let state = new Tensor('float32', new Float32Array(2 * 128), [2, 1, 128]);
  const sr = new Tensor('int64', [BigInt(RATE)], []);
  const input = new Float32Array(CONTEXT + VAD_FRAME);
  return async (samples) => {
    input.copyWithin(0, VAD_FRAME);
    input.fill(0, CONTEXT);
    input.set(samples, CONTEXT);
    const { output, stateN } = await vad({ input: new Tensor('float32', input.slice(), [1, input.length]), sr, state });
    state = stateN;
    return output.data[0];
  };
}

/** How likely is a voice, for every 0.032 seconds. */
export async function voiceProbabilities(vad, lib, audio, onProgress = () => {}) {
  const detect = createVoiceDetector(vad, lib);
  const out = [];
  for (let i = 0; i < audio.length; i += VAD_FRAME) {
    out.push(await detect(audio.subarray(i, i + VAD_FRAME)));
    if (out.length % 300 === 0) onProgress(i / audio.length);
  }
  return out;
}

/** The same loudness for a whisper and a shout. */
export function level(audio) {
  let sum = 0;
  let peak = 1e-6;
  for (const v of audio) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
  const gain = Math.min(MOST_GAIN, LEVEL / (Math.sqrt(sum / audio.length) + 1e-6), 0.95 / peak);
  return gain > 1 ? audio.map((v) => v * gain) : audio;
}

/** Remembers how sure the model was of every piece of a word. */
class Confidence {
  values = [];

  _call(ids, logits) {
    const { data } = logits;
    let top = -Infinity;
    for (const v of data) if (v > top) top = v;
    let sum = 0;
    for (const v of data) sum += Math.exp(v - top);
    this.values.push(1 / sum);
    return logits;
  }
}

/**
 * Loudness that follows the speaker: quiet, distant voices are raised, and a loud
 * voice close by stays as it is. The gain looks at the loudest half second nearby.
 */
export function evenOut(audio) {
  const block = RATE / 4;
  const count = Math.ceil(audio.length / block);
  const power = new Float32Array(count);
  for (let b = 0; b < count; b += 1) {
    const part = audio.subarray(b * block, (b + 1) * block);
    for (const v of part) power[b] += v * v;
    power[b] /= part.length;
  }
  const gains = new Float32Array(count);
  for (let b = 0; b < count; b += 1) {
    let loudest = 1e-9;
    for (let k = Math.max(0, b - NEARBY); k <= Math.min(count - 1, b + NEARBY); k += 1) {
      loudest = Math.max(loudest, (power[k] + (power[k + 1] ?? power[k])) / 2);
    }
    gains[b] = Math.min(MOST_GAIN, Math.max(1, (LEVEL * 1.5) / Math.sqrt(loudest)));
  }
  const out = new Float32Array(audio.length);
  for (let i = 0; i < out.length; i += 1) { // from one gain to the next without steps
    const at = Math.max(0, i / block - 0.5);
    const b = Math.floor(at);
    const next = gains[Math.min(count - 1, b + 1)];
    out[i] = Math.max(-1, Math.min(1, audio[i] * (gains[b] + (next - gains[b]) * (at - b))));
  }
  return out;
}

/** A list for generate() that notes how sure the model was. */
function listenIn({ LogitsProcessorList, LogitsProcessor }) {
  const confidence = new Confidence();
  const list = new LogitsProcessorList();
  list.push(new (class extends LogitsProcessor { _call(...args) { return confidence._call(...args); } })());
  return { confidence, list };
}

/** The same for the small live model. It gives no word times, so they are spread evenly. */
export async function hearSmall({ model, processor }, lib, audio) {
  const seconds = audio.length / RATE;
  const { confidence, list } = listenIn(lib);
  const output = await model.generate({ ...await processor(audio), logits_processor: list, max_new_tokens: Math.max(8, Math.ceil(seconds * 7)) });
  const text = processor.tokenizer.decode(output[0].tolist(), { skip_special_tokens: true }).trim();
  const { values } = confidence;
  const sure = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  const all = text.split(/\s+/).filter(Boolean);
  const each = seconds / Math.max(1, all.length);
  return { text, second: text, sure, words: all.map((word, i) => ({ text: word, start: i * each, end: (i + 1) * each, sure })) };
}

/** One piece of up to 30 seconds. Times are seconds from its start. */
export async function hear({ model, processor }, lib, audio, language) {
  const inputs = await processor(audio, { language });
  const { confidence, list } = listenIn(lib);
  const seconds = audio.length / RATE;
  const { sequences, past_key_values: past, alignment_logits: timing } = await model.generate({
    ...inputs,
    logits_processor: list,
    max_new_tokens: Math.ceil(24 + seconds * 14), // nobody speaks faster: this ends endless loops
    return_dict_in_generate: true,
    return_alignment_logits: true,
  });
  await past?.dispose();
  const ids = sequences[0].tolist().map(Number).slice(inputs.decoder_input_ids.dims[1]);
  const { tokenizer } = processor;
  const text = tokenizer.decode(ids, { skip_special_tokens: true }).trim();
  const aligned = processor.align_word_timestamps(text, timing, language);
  const second = secondOpinion(processor, timing.word_timestamp_logits);

  // How sure was the model of each word? A word is one or more pieces.
  const special = new Set(tokenizer.all_special_ids);
  const sure = [];
  ids.forEach((id, i) => {
    if (special.has(id)) return;
    const piece = tokenizer.convert_ids_to_tokens?.([id])[0] ?? tokenizer._tokenizer.id_to_token(id);
    const p = confidence.values[i] ?? 1;
    if (piece.startsWith('\u2581') || !sure.length) sure.push(p);
    else sure[sure.length - 1] = Math.min(sure.at(-1), p);
  });
  const all = text.split(/\s+/).filter(Boolean);
  let j = 0;
  const words = aligned.chunks.map(({ text: word, timestamp: [start, end] }) => {
    while (j < all.length - 1 && all[j] !== word) j += 1;
    const p = sure.length === all.length ? sure[j] : 1;
    j += 1;
    return { text: word, start, end, sure: p };
  });
  return { text, words, second, sure: sure.length ? sure.reduce((a, b) => a + b, 0) / sure.length : 0 };
}

/** The model has a second, simpler listener for its word times. What did that one hear? */
function secondOpinion(processor, tensor) {
  const [, frames, size] = tensor.dims;
  const data = tensor.type === 'float32' ? tensor.data : tensor.to('float32').data;
  const { alignment_tokenizer: tokenizer } = processor;
  const blank = tokenizer.convert_tokens_to_ids('\u2581');
  const ids = [];
  let last = -1;
  for (let t = 0; t < frames; t += 1) {
    let best = 0;
    for (let k = 1; k < size; k += 1) if (data[t * size + k] > data[t * size + best]) best = k;
    if (best !== last && best !== blank) ids.push(best);
    last = best;
  }
  return ids.length ? tokenizer.decode(ids) : '';
}

/**
 * The whole sound. tools: { model, processor, vad, lib }
 * listen: which model hears a piece (hear or hearSmall). longest: seconds of one piece.
 * nearbyOnly: in a crowd, leave out sentences of strangers. In new mixtures of real voices it
 * removed 34% of the strangers' words and cost nothing in 13 other groups of recordings (at most
 * 0.04 more wrong words in 100). One or two people talking nearby are still heard. Measured with the
 * accurate model only, so the page does not use it for the small one.
 * Returns { words, parts } with times in seconds.
 */
export async function recognize(tools, audio, { language = null, onProgress = () => {}, listen = hear, longest = MAX_CHUNK, nearbyOnly = false } = {}) {
  const { lib, vad } = tools;
  const seconds = audio.length / RATE;
  const even = evenOut(audio);
  const probabilities = await voiceProbabilities(vad, lib, even, (p) => onProgress(p * 0.08));
  const parts = speechParts(probabilities, seconds);
  const chunks = toChunks(parts, probabilities, longest);
  const total = chunks.reduce((sum, c) => sum + c.end - c.start, 0);
  const words = [];
  let done = 0;
  for (const chunk of chunks) {
    const piece = even.slice(Math.round(chunk.start * RATE), Math.round(chunk.end * RATE));
    const heard = await listen(tools, lib, piece, language);
    if (!isInvented(heard)) {
      for (const w of heard.words) words.push({ ...w, start: w.start + chunk.start, end: w.end + chunk.start, unsure: w.sure < UNSURE });
    }
    done += chunk.end - chunk.start;
    onProgress(0.08 + 0.92 * (done / total));
  }
  onProgress(1);
  if (!nearbyOnly) return { words, parts };
  const drop = new Set(strangers(toSentences(words), loudness(audio), probabilities).flatMap((s) => s.words));
  return { words: words.filter((w) => !drop.has(w)), parts };
}

/** Text the model made up from noise or music: it is unsure, or its second listener heard nothing. */
export function isInvented({ text, second, sure }) {
  if (!/[\p{L}\p{N}]/u.test(text)) return true;
  return !/[\p{L}\p{N}]/u.test(second) || sure < INVENTED;
}
