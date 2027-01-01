// Runs the speech models in their own thread. It is started from a blob, so the
// page's security rules hold here too: only this website and Hugging Face can
// be reached, and nothing but model files is ever asked for.
import * as lib from '../../vendor/transformers/speech-lib.js?v=fa18d77f';
import { HOST, MODELS } from './models.js?v=fa18d77f';
import { recognize, hear, hearSmall, level, isInvented, createVoiceDetector, UNSURE } from './recognize.js?v=fa18d77f';
import { RATE, VAD_FRAME, toSentences, createLoopFilter, createLiveCutter } from './segments.js?v=fa18d77f';

const { env } = lib;
const VENDOR = new URL('../../vendor/', import.meta.url);
env.localModelPath = VENDOR.href;
env.useBrowserCache = true; // keeps the model for the next time, also offline
env.useWasmCache = false;
env.backends.onnx.wasm.wasmPaths = new URL('transformers/', VENDOR).href;
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(8, Math.max(1, Math.floor(navigator.hardwareConcurrency * 0.75))) : 1;
const allowed = [VENDOR.href, ...Object.values(MODELS).map(({ id, revision }) => `${HOST}${id}/resolve/${revision}/`)];
env.fetch = (url, options) => {
  if (!allowed.some((start) => String(url).startsWith(start))) return Promise.reject(new Error(`Blocked: ${url}`));
  return fetch(url, { ...options, method: 'GET', body: undefined, credentials: 'omit', referrerPolicy: 'no-referrer' });
};

const tell = (type, data = {}) => self.postMessage({ type, ...data });
let tools = null;
let device = 'wasm';
let small = false;
// The small model hears short pieces, because it gives no times: a word is then at most a few seconds off.
const SMALL = { listen: (parts, _, piece) => hearSmall(parts, lib, piece), longest: 8 };

async function hasGraphicsCard() {
  try {
    const adapter = await navigator.gpu?.requestAdapter();
    return Boolean(adapter) && !adapter.info?.isFallbackAdapter;
  } catch { return false; }
}

async function load({ model: name, graphics }) {
  small = name === 'small';
  env.allowLocalModels = true; // the small voice detector is part of this website
  env.allowRemoteModels = false;
  const vad = tools?.vad ?? await lib.PreTrainedModel.from_pretrained('silero', { config: { model_type: 'custom' }, dtype: 'fp32', device: 'wasm' });
  env.allowLocalModels = false;
  env.allowRemoteModels = true;
  const { id, revision, dtype } = MODELS[name];
  const progress = (p) => { if (p.status === 'progress_total') tell('download', { loaded: p.loaded, total: p.total }); };
  const options = { revision, dtype, progress_callback: progress };
  const [Model, Processor] = small
    ? [lib.MoonshineForConditionalGeneration, lib.MoonshineProcessor]
    : [lib.CohereAsrV2ForConditionalGeneration, lib.CohereAsrV2Processor];
  const processor = await Processor.from_pretrained(id, options);
  const start = (where) => Model.from_pretrained(id, { ...options, device: where });
  let model;
  device = graphics && (await hasGraphicsCard()) ? 'webgpu' : 'wasm';
  try {
    model = await start(device);
  } catch (error) {
    if (device === 'wasm') throw error;
    tell('note', { text: `The graphics card could not be used (${error.message}). Using the processor.` });
    device = 'wasm';
    model = await start(device);
  }
  tools = { model, processor, vad, lib };
  tell('loaded', { device, threads: env.backends.onnx.wasm.numThreads });
}

async function transcribe({ audio, language }) {
  const run = () => recognize(tools, audio, { language, ...(small ? SMALL : { nearbyOnly: true }), onProgress: (part) => tell('progress', { part }) });
  let result;
  try {
    result = await run();
  } catch (error) {
    if (device !== 'webgpu') throw error;
    tell('note', { text: `The graphics card failed (${error.message}). Trying again with the processor, which is slower.` });
    await load({ model: small ? 'small' : 'accurate', graphics: false });
    result = await run();
  }
  tell('done', { sentences: toSentences(result.words).filter(createLoopFilter()) });
}

// ---- Live: sound arrives in pieces, text leaves as soon as somebody pauses ----
const KEEP = 30 * RATE;
let live = null;

function startLive({ language }) {
  live = {
    language: language || null,
    detect: createVoiceDetector(tools.vad, lib),
    cutter: createLiveCutter(),
    isNew: createLoopFilter(),
    buffer: new Float32Array(KEEP), // the last 30 seconds, as a ring
    received: 0,
    examined: 0,
    busy: false,
    talking: false,
    loudest: 0.09,
    waiting: [],
  };
}

function addSound({ samples }) {
  if (!live) return;
  for (const s of samples) { live.buffer[live.received % KEEP] = s / 32768; live.received += 1; }
  listenLive(live);
}

function copy(me, from, to) {
  const out = new Float32Array(Math.max(0, to - from));
  for (let i = 0; i < out.length; i += 1) out[i] = me.buffer[(from + i) % KEEP];
  return out;
}

/** Raises quiet voices. Live, only the last seconds can tell how loud the speaker is. */
function louder(me, samples) {
  const now = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
  me.loudest = Math.max(now, me.loudest * 0.985); // halves in about 1.5 seconds
  const gain = Math.min(12, Math.max(1, 0.09 / Math.max(me.loudest, 1e-6)));
  return samples.map((v) => Math.max(-1, Math.min(1, v * gain)));
}

async function listenLive(me) {
  if (me.busy) return;
  me.busy = true;
  while (me === live && (me.received - me.examined >= VAD_FRAME || me.waiting.length)) {
    // First look for pauses in everything that came in, then write down the oldest part.
    while (me === live && me.received - me.examined >= VAD_FRAME) {
      const part = me.cutter.next(await me.detect(louder(me, copy(me, me.examined, me.examined + VAD_FRAME))));
      me.examined += VAD_FRAME;
      if (me.cutter.talking !== me.talking) { me.talking = me.cutter.talking; tell('talking', { on: me.talking }); }
      if (part) {
        const from = Math.max(0, part.start * VAD_FRAME - 0.3 * RATE);
        const to = Math.min(me.received, part.end * VAD_FRAME + 0.25 * RATE);
        me.waiting.push({ from: from / RATE, end: (part.end * VAD_FRAME) / RATE, audio: copy(me, from, to) });
      }
    }
    const next = me.waiting.shift();
    if (!next || me !== live) continue;
    const audio = level(next.audio);
    const heard = small ? await hearSmall(tools, lib, audio) : await hear(tools, lib, audio, me.language);
    if (me !== live || isInvented(heard)) continue;
    const words = heard.words.map((w) => ({ ...w, start: w.start + next.from, end: Math.min(next.end, w.end + next.from), unsure: w.sure < UNSURE }));
    const sentences = toSentences(words).filter(me.isNew);
    if (sentences.length) tell('text', { sentences, end: next.end });
  }
  me.busy = false;
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') await load(data);
    else if (data.type === 'transcribe') await transcribe(data);
    else if (data.type === 'live') startLive(data);
    else if (data.type === 'sound') addSound(data);
  } catch (error) {
    tell('error', { message: String(error?.message ?? error) });
  }
};
tell('ready');
