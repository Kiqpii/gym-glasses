// Pure rules for speech: where is somebody talking, and where does a sentence
// end. No browser and no model in here, so it can be tested on its own.
export const RATE = 16000;
export const VAD_FRAME = 512; // samples: 0.032 seconds

const VAD = {
  start: 0.3,      // a voice begins above this probability
  end: 0.15,       // and ends below this one
  minSpeech: 0.2,  // seconds; shorter is a click
  minSilence: 0.35,
  pad: 0.6,        // kept around the voice, so no first or last sound is cut
};
export const MAX_CHUNK = 28; // seconds the model hears at once
const JOIN_GAP = 1.6;        // pauses up to this long stay inside a chunk

/** Probabilities per frame -> [{ start, end }] in seconds. */
export function speechParts(probabilities, length, options = {}) {
  const o = { ...VAD, ...options };
  const frame = VAD_FRAME / RATE;
  const parts = [];
  let start = -1;
  let quiet = 0;
  probabilities.forEach((p, i) => {
    if (start < 0) {
      if (p >= o.start) { start = i; quiet = 0; }
      return;
    }
    quiet = p < o.end ? quiet + 1 : 0;
    if (quiet * frame >= o.minSilence) {
      parts.push([start, i - quiet + 1]);
      start = -1;
    }
  });
  if (start >= 0) parts.push([start, probabilities.length - quiet]);
  return parts
    .map(([a, b]) => ({ start: a * frame, end: b * frame }))
    .filter((part) => part.end - part.start >= o.minSpeech)
    .map(({ start: a, end: b }) => ({ start: Math.max(0, a - o.pad), end: Math.min(length, b + o.pad) }));
}

/** Joins and cuts the parts into pieces the model can hear at once. */
export function toChunks(parts, probabilities, max = MAX_CHUNK) {
  const chunks = [];
  for (const part of parts) {
    let { start } = part;
    while (part.end - start > max) {
      const cut = quietest(probabilities, start + max * 0.5, start + max);
      push({ start, end: cut });
      start = cut;
    }
    push({ start, end: part.end });
  }
  return chunks;

  function push(next) {
    const last = chunks.at(-1);
    if (last && next.start > last.end - 1e-6 && next.start - last.end <= JOIN_GAP && next.end - last.start <= max) last.end = next.end;
    else if (last && next.start < last.end) { // padding made them overlap
      if (next.end - last.start <= max) last.end = next.end;
      else chunks.push({ start: last.end, end: next.end });
    } else chunks.push({ ...next });
  }
}

function quietest(probabilities, from, to) {
  const frame = VAD_FRAME / RATE;
  let best = Math.floor(to / frame);
  let lowest = Infinity;
  for (let i = Math.floor(from / frame); i < Math.min(probabilities.length - 2, Math.floor(to / frame)); i += 1) {
    const sum = probabilities[i] + probabilities[i + 1] + probabilities[i + 2];
    if (sum <= lowest) { lowest = sum; best = i + 1; }
  }
  return best * frame;
}

/**
 * In a crowd the model can get stuck and repeat one sentence for ever.
 * Returns a function: is this sentence new enough to keep? People do say things
 * twice, so only the third time within a minute is dropped.
 */
export function createLoopFilter() {
  const heard = new Map();
  return ({ text, start }) => {
    const key = text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '');
    if (key.split(/\s+/).length < 4) return true; // "Yes, yes, yes."
    const times = (heard.get(key) ?? []).filter((t) => start - t < 60);
    heard.set(key, [...times, start]);
    return times.length < 2;
  };
}

const CROWD = {
  around: 30,    // seconds before and after a sentence that show whether this is a crowd
  shortest: 15,  // seconds. A shorter recording cannot show that
  voiced: 0.6,   // a crowd: even the quietest quarter of that time holds voices
  above: 10,     // dB. Somebody near you stands further above the sound around than this
  unsure: 0.6,   // such a sentence, and the model was this unsure: nobody was talking to you
  closer: 9,     // dB. Or somebody else is this much louder ...
  samePlace: 5,  // dB. ... while the sound around is about the same
  within: 60,    // seconds
  guessed: 0.45, // hidden like that, and the model was only guessing ...
  farther: 6,    // dB. ... while somebody else is this much louder: also without a dense crowd
  faint: 8,      // dB. A sentence this hidden that comes back almost the same ...
  again: 30,     // ... within so many seconds was made up from the babble
  alike: 0.8,    // share of equal words
};
const PIECE = 0.1; // seconds of one loudness value

/** Loudness in dB of every 0.1 second. */
export function loudness(audio) {
  const size = RATE * PIECE;
  return Array.from({ length: Math.floor(audio.length / size) }, (_, i) => {
    let sum = 0;
    for (let k = i * size; k < (i + 1) * size; k += 1) sum += audio[k] * audio[k];
    return 20 * Math.log10(Math.max(1e-5, Math.sqrt(sum / size)));
  });
}

/** The value that this share (0 to 1) of the list stays below. */
function share(list, part) {
  const sorted = [...list].sort((a, b) => a - b);
  const at = (sorted.length - 1) * part;
  const low = Math.floor(at);
  return sorted[low] + (at - low) * ((sorted[low + 1] ?? sorted[low]) - sorted[low]);
}

const wordsOf = (sentence) => sentence.words.flatMap(({ text = '' }) => text.toLowerCase().replace(/[^\p{L}\p{N}_ ]/gu, '').split(' ').filter(Boolean));

/** How much of two lists of words is the same, in the same order: 0 to 1. */
function alike(a, b) {
  let row = new Array(b.length + 1).fill(0);
  for (const word of a) {
    const next = [0];
    b.forEach((other, i) => next.push(word === other ? row[i] + 1 : Math.max(row[i + 1], next[i])));
    row = next;
  }
  return (2 * row[b.length]) / (a.length + b.length);
}

/**
 * Finds the sentences of strangers in a crowd. Each of them is hidden in the
 * babble; somebody who talks to you stands out of it, even from far away.
 * Without a dense crowd only guesses and repeats are dropped, never a clear sentence. Give it the sentences, loudness()
 * of the untouched sound and the voice probabilities per frame.
 */
export function strangers(sentences, levels, probabilities) {
  const long = levels.length * PIECE >= CROWD.shortest;
  const around = ([from, to], seconds) => [Math.max(0, from - seconds / PIECE), Math.min(levels.length, to + seconds / PIECE)];
  const voice = (piece) => probabilities[Math.min(probabilities.length - 1, Math.floor(((piece + 0.5) * PIECE * RATE) / VAD_FRAME))];
  const known = sentences.map((sentence) => {
    const { start, end, words } = sentence;
    const from = Math.max(0, Math.min(Math.floor(start / PIECE), levels.length - 3));
    const span = [from, Math.min(levels.length, Math.max(from + 3, Math.ceil(end / PIECE)))];
    const own = levels.slice(...span);
    const level = share(own, 0.8);
    const floor = share(levels.slice(...around(span, 5)), 0.1);
    const [a, b] = around(span, CROWD.around);
    const quiet = share(levels.slice(a, b), 0.25);
    let sum = 0;
    let count = 0;
    for (let i = a; i < b; i += 1) if (levels[i] <= quiet) { sum += voice(i); count += 1; }
    return {
      sentence, start, level, floor,
      text: wordsOf(sentence),
      above: level - Math.min(floor, share(own, 0.1)),
      voiced: sum / count,
      sure: words.reduce((total, w) => total + w.sure, 0) / words.length,
    };
  });
  const closer = (one, by, clear = -Infinity) => known.some((other) => other.sure >= 0.8 && other.above >= clear && other.level - one.level >= by
    && Math.abs(other.floor - one.floor) <= CROWD.samePlace && Math.abs(other.start - one.start) <= CROWD.within);
  const faint = known.filter((one) => one.above < CROWD.faint && one.text.length >= 4);
  const repeated = (one) => faint.includes(one) && faint.some((other) => other !== one
    && Math.abs(other.start - one.start) <= CROWD.again && alike(one.text, other.text) >= CROWD.alike);
  return known.filter((one) => {
    if (one.above >= CROWD.above) return false;
    if (repeated(one) || (one.sure < CROWD.guessed && closer(one, CROWD.farther, 10))) return true;
    return long && one.voiced >= CROWD.voiced && (one.sure < CROWD.unsure || closer(one, CROWD.closer));
  }).map(({ sentence }) => sentence);
}

/**
 * Cuts a live stream into utterances. Give it one probability per frame.
 * Returns { start, end } (in frames) when somebody stops talking.
 */
export function createLiveCutter({ silence = 0.5, longest = 10 } = {}) {
  const frame = VAD_FRAME / RATE;
  let index = 0;
  let start = -1;
  let quiet = 0;
  let voiced = 0;
  return {
    get talking() { return start >= 0; },
    next(p) {
      const i = index;
      index += 1;
      if (start < 0) {
        if (p < VAD.start) return null;
        start = i;
        quiet = 0;
        voiced = 0;
      }
      if (p < VAD.end) quiet += 1; else { quiet = 0; voiced += 1; }
      const long = (i - start) * frame >= longest;
      // After a while, a short pause is enough: the text must not wait for ever.
      const needed = (i - start) * frame >= longest * 0.6 ? 0.2 : silence;
      if (quiet * frame < needed && !long) return null;
      const part = { start, end: i - quiet + 1 };
      const isVoice = voiced * frame >= VAD.minSpeech;
      start = -1;
      return isVoice ? part : null;
    },
  };
}

const ENDS = /[.!?\u2026\u061f\u3002]["'\u201d\u2019\u00bb)\]]*$/;
const NOT_THE_END = /(?:^|\s)(?:mr|mrs|ms|dr|prof|st|vs|e\.g|i\.e|[a-z])\.$/i;
const LONG_PAUSE = 1.2;  // seconds of silence that end a sentence without a full stop
const TOO_LONG = 14;     // seconds: then a shorter pause or a comma is enough

/** Words [{ text, start, end, sure }] -> sentences [{ start, end, text, words }]. */
export function toSentences(words) {
  const sentences = [];
  let open = [];
  const close = () => {
    if (open.length) {
      sentences.push({
        start: open[0].start,
        end: open.at(-1).end,
        text: open.map((w) => w.text).join(' '),
        words: open,
      });
    }
    open = [];
  };
  words.forEach((word, i) => {
    open.push(word);
    const next = words[i + 1];
    const pause = next ? next.start - word.end : Infinity;
    const length = word.end - open[0].start;
    const fullStop = ENDS.test(word.text) && !(NOT_THE_END.test(word.text) && pause < 0.5);
    if (fullStop || pause >= LONG_PAUSE || (length > TOO_LONG && (pause > 0.35 || /[,;:]$/.test(word.text)))) close();
  });
  close();
  return sentences;
}
