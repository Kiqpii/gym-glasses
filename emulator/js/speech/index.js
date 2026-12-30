// Speech recognition of the emulator: which mode, when the model is loaded,
// and when a sentence reaches the app. Everything runs on this computer.
import { startEngine, isDownloaded, soundOf } from './engine.js';
import { MODELS, LANGUAGES } from './models.js';
import { createPanel, asText, asSubtitles, clock } from './panel.js';
import { createTimeline } from './timeline.js';
import { fingerprint, findTranscript, saveTranscript } from './library.js';
import { guessLanguage } from './language.js';

const $ = (id) => document.getElementById(id);
const PREFS_KEY = 'glasses-emulator:speech';
const VERSION = 1; // a higher number makes old transcripts be made again

/**
 * deliver(text)            the app hears this sentence
 * getApp()                 { name, speech, languages }
 * hold(), release(restart) stop the video while it is transcribed, and go on
 */
export function createSpeech({ video, sound, deliver, getApp, hold, release, say }) {
  let prefs = { mode: 'accurate', liveMode: 'small', language: '', graphics: true };
  try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(PREFS_KEY)) }; } catch { /* first visit */ }
  const savePrefs = () => localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));

  let source = null;  // { file, webcam, key, transcript }
  let engine = null;  // while something is loading or being transcribed
  let live = null;
  let ready = false;  // can the app receive a sentence?
  let detected = null;

  const timeline = createTimeline((sentence) => { if (sentence.text) deliver(sentence.text); });
  const panel = createPanel({
    jump(seconds) { if (!source?.webcam) video.currentTime = seconds; },
    corrected: save,
  });
  const mode = () => (source?.webcam ? prefs.liveMode : prefs.mode);

  // ---- What the panel says ----
  function show(text, { bad = false, bar = null, button = null, cancel = false } = {}) {
    $('speech-state').textContent = text;
    $('speech-state').classList.toggle('is-bad', bad);
    $('speech-bar').hidden = bar === null;
    if (bar !== null) $('speech-bar').value = bar;
    $('speech-go').hidden = !button;
    if (button) $('speech-go').textContent = button;
    $('speech-cancel').hidden = !cancel;
  }

  function showLanguage() {
    const { speech, languages } = getApp();
    const english = speech && languages?.length === 1 && languages[0] === 'en';
    const other = prefs.language || detected;
    $('speech-only').hidden = !english;
    $('speech-only').textContent = english && other && other !== 'en'
      ? `This app understands only English, but this is ${LANGUAGES[other]}. It will not work well.`
      : 'This app understands only English.';
    $('speech-only').classList.toggle('is-bad', english && Boolean(other) && other !== 'en');
  }

  async function idle() {
    if (engine || live) return;
    $('speech-again').hidden = !source?.transcript;
    if (!source) { show('Load a video, and its speech can be turned into text on this computer.'); return; }
    if (mode() === 'off') { show('Off. You can still type below.'); return; }
    const model = MODELS[mode() === 'accurate' ? 'accurate' : liveModel()];
    const mine = source;
    const here = await isDownloaded(mode() === 'accurate' ? 'accurate' : liveModel());
    if (mine !== source || engine || live) return;
    const size = here ? '' : ` The first time downloads ${model.megabytes} MB. After that it also works offline.`;
    if (isLive()) show(`Not listening yet.${mode() === 'small' ? ' This model knows only English.' : ''}${size}`, { button: 'Start listening' });
    else if (source.transcript) {
      const { sentences, language } = source.transcript;
      show(sentences.length ? `${sentences.length} sentences, ${LANGUAGES[language] ?? 'language unknown'}. Saved in this browser.` : 'No speech was found in this video.');
    } else show(`Not transcribed yet.${size}`, { button: here ? 'Transcribe' : `Download and transcribe` });
  }

  // ---- A whole video before it plays ----
  function useTranscript(transcript) {
    source.transcript = transcript;
    detected = transcript.language;
    panel.show(transcript.sentences);
    timeline.set(transcript.sentences);
    timeline.from(video.currentTime);
    showLanguage();
  }

  function save() {
    if (!source?.key || !source.transcript) return;
    saveTranscript(source.key, source.transcript).catch(() => say('The transcript could not be saved in this browser.'));
  }

  async function transcribe() {
    if (!source?.file || engine) return;
    const mine = source;
    stopLive();
    hold();
    show('Reading the sound of the video…', { bar: 0, cancel: true });
    // Reserved now, so a second click cannot start it twice.
    engine = { stop() {} };
    const fail = (message) => { end(); show(message, { bad: true, button: 'Try again' }); release(false); };
    let audio;
    try { audio = await soundOf(mine.file); } catch (error) { if (mine === source && engine) fail(error.message); return; }
    if (mine !== source || !engine) return;
    if (!audio) { fail('This video has no sound that the browser can read.'); return; }
    const seconds = audio.length / 16000;
    const model = MODELS.accurate;
    const language = prefs.language || null;
    let began = 0;
    engine = startEngine({
      model: 'accurate',
      graphics: prefs.graphics,
      on: {
        download: ({ loaded, total }) => show(`Loading the speech model: ${Math.round(loaded / 1e6)} of ${Math.round(total / 1e6)} MB`, { bar: loaded / total, cancel: true }),
        loaded: ({ device, threads }) => {
          began = performance.now();
          say(`${model.name} is ready on the ${device === 'webgpu' ? 'graphics card' : `processor (${threads} ${threads === 1 ? 'thread' : 'threads'})`}.`);
          show('Listening to the video…', { bar: 0, cancel: true });
          engine.send({ type: 'transcribe', audio, language }, [audio.buffer]);
        },
        progress: ({ part }) => {
          const left = part > 0.1 ? Math.ceil(((performance.now() - began) / 1000) * (1 / part - 1)) : null;
          show(`Listening to the video: ${Math.round(part * 100)}%${left === null ? '' : `, about ${clock(left)} left`}`, { bar: part, cancel: true });
        },
        note: ({ text }) => say(text),
        error: ({ message }) => fail(`Transcribing failed: ${message}`),
        done: ({ sentences }) => {
          const took = (performance.now() - began) / 1000;
          say(`Transcribed ${clock(seconds)} of sound in ${clock(took)}: ${sentences.length} sentences.`);
          end();
          useTranscript({
            version: VERSION,
            name: mine.file.name,
            language: language ?? guessLanguage(sentences.map((s) => s.text).join(' ')),
            sentences,
          });
          save();
          idle();
          release(true);
        },
      },
    });
  }

  function end() {
    engine?.stop();
    engine = null;
  }

  // ---- Live ----
  const isLive = () => mode() === 'small' || mode() === 'live';
  const liveModel = () => (mode() === 'small' ? 'small' : 'accurate');

  function stopLive() {
    if (!live) return;
    live.engine.stop();
    live.stopSound?.();
    live = null;
    panel.show([]);
  }

  async function startLive() {
    if (!source || live) return;
    const me = { engine: null, stopSound: null, sentences: [], delays: [], base: Infinity, on: false, generation: 0 };
    live = me;
    panel.show(me.sentences);
    const model = MODELS[liveModel()];
    const fail = (message) => { stopLive(); show(message, { bad: true, button: 'Try again' }); };
    const state = (text) => show(text, { cancel: true });
    /** Starts a new, empty stream of sound. Late text of the old one is dropped. */
    me.reset = () => {
      if (!me.on) return;
      me.base = Infinity;
      me.count = 0;
      me.engine.send({ type: 'live', language: prefs.language });
    };
    me.engine = startEngine({
      model: liveModel(),
      graphics: prefs.graphics,
      on: {
        download: ({ loaded, total }) => show(`Loading the live model: ${Math.round(loaded / 1e6)} of ${Math.round(total / 1e6)} MB`, { bar: loaded / total, cancel: true }),
        note: ({ text }) => say(text),
        error: ({ message }) => fail(`Listening failed: ${message}`),
        async loaded({ device, threads }) {
          say(`${model.name} is ready on the ${device === 'webgpu' ? 'graphics card' : `processor (${threads} ${threads === 1 ? 'thread' : 'threads'})`}.`);
          try {
            if (source?.webcam && sound.source !== 'mic') await sound.setSource('mic');
            const stop = await sound.listen((samples) => {
              me.count += samples.length;
              // When did second 0 of this stream happen? The quickest piece knows best.
              me.base = Math.min(me.base, performance.now() - (me.count / 16000) * 1000);
              me.engine.send({ type: 'sound', samples: samples.slice() });
            });
            if (live !== me) { stop(); return; }
            me.stopSound = stop;
          } catch (error) {
            fail(source?.webcam ? 'The microphone could not be used. Allow it with the icon in the address bar, then try again.' : error.message);
            return;
          }
          me.on = true;
          me.reset();
          state('Listening…');
        },
        talking: ({ on }) => state(on ? 'Someone is talking…' : average()),
        text({ sentences, end }) {
          const now = (performance.now() - me.base) / 1000; // on the clock of the sound
          for (const sentence of sentences) {
            const delay = Math.max(0, now - end);
            const at = source.webcam ? sentence.start : Math.max(0, video.currentTime - (now - sentence.start));
            me.delays.push(delay);
            panel.add({ ...sentence, start: at, end: at + sentence.end - sentence.start, delay });
            if (ready) deliver(sentence.text);
          }
          state(average());
        },
      },
    });
    function average() {
      const last = me.delays.slice(-10);
      return last.length ? `Listening. Text comes ${(last.reduce((a, b) => a + b, 0) / last.length).toFixed(1)} seconds after the voice.` : 'Listening…';
    }
    show('Starting…', { cancel: true });
  }

  // ---- Controls ----
  $('speech-mode').addEventListener('change', () => {
    if (source?.webcam) prefs.liveMode = $('speech-mode').value; else prefs.mode = $('speech-mode').value;
    savePrefs();
    cancel();
    const saved = mode() === 'accurate' ? source?.transcript?.sentences ?? [] : [];
    panel.show(saved);
    timeline.set(saved);
    timeline.from(video.currentTime);
    idle();
  });
  $('speech-language').append(...Object.entries(LANGUAGES).map(([code, name]) => new Option(name, code)));
  $('speech-language').value = prefs.language;
  $('speech-language').addEventListener('change', () => { prefs.language = $('speech-language').value; savePrefs(); showLanguage(); live?.reset?.(); });
  $('speech-graphics').checked = prefs.graphics;
  $('speech-graphics').addEventListener('change', () => { prefs.graphics = $('speech-graphics').checked; savePrefs(); });
  $('speech-go').addEventListener('click', () => { sound.unlock().catch(() => {}); if (mode() === 'accurate') transcribe(); else startLive(); });
  $('speech-again').addEventListener('click', () => {
    if (!source.transcript?.sentences.some((s) => s.corrected) || window.confirm('Your corrections to this transcript will be lost. Transcribe again?')) transcribe();
  });
  function cancel() {
    const busy = Boolean(engine);
    end();
    stopLive();
    idle();
    if (busy) release(false);
  }
  $('speech-cancel').addEventListener('click', cancel);

  let exportUrl = null;
  function download(text, ending, type) {
    if (exportUrl) URL.revokeObjectURL(exportUrl);
    exportUrl = URL.createObjectURL(new Blob([text], { type }));
    const link = document.createElement('a');
    link.href = exportUrl;
    link.download = `${(source?.file?.name ?? 'webcam').replace(/\.[^.]+$/, '')}.${ending}`;
    link.click();
  }
  const lines = () => (isLive() ? live?.sentences : source?.transcript?.sentences) ?? [];
  $('export-text').addEventListener('click', () => download(asText(lines()), 'txt', 'text/plain'));
  $('export-subtitles').addEventListener('click', () => download(asSubtitles(lines()), 'srt', 'application/x-subrip'));

  setInterval(() => {
    if (!source || engine || mode() !== 'accurate' || !source.transcript || video.seeking) return;
    panel.follow(video.currentTime);
    if (!ready) return;
    if (video.ended) timeline.finish(video.duration);
    else timeline.reach(video.currentTime);
  }, 50);

  idle();
  return {
    /** A new video or webcam. Resolves to true if the video must wait for the transcript. */
    async opened(next) {
      source = { ...next, transcript: null };
      const mine = source;
      detected = null;
      $('speech-mode').querySelector('[value=accurate]').disabled = Boolean(next.webcam);
      $('speech-mode').value = mode();
      panel.show([]);
      timeline.set([]);
      showLanguage();
      if (next.file) {
        try {
          mine.key = await fingerprint(next.file);
          const saved = await findTranscript(mine.key);
          if (mine !== source) return true;
          if (saved?.version === VERSION) useTranscript(saved);
        } catch { say('Saved transcripts cannot be used in this browser window.'); }
      }
      idle();
      return this.appChanged();
    },
    closed() {
      end();
      stopLive();
      source = null;
      ready = false;
      timeline.set([]);
      panel.show([]);
      idle();
    },
    /** Another app: does it need the speech, and is the model already here? */
    async appChanged() {
      showLanguage();
      if (!source?.file || source.transcript || engine || mode() !== 'accurate' || !getApp().speech) return Boolean(engine);
      const mine = source;
      if (!(await isDownloaded('accurate')) || mine !== source || engine) return Boolean(engine);
      transcribe();
      return true;
    },
    /** The app starts from zero at this moment of the video. */
    jumped(seconds) { ready = false; timeline.from(seconds); live?.reset?.(); },
    appStopped() { ready = false; },
    appReady() { ready = true; },
    /** Does the app wait for sentences of this video? */
    get needed() { return Boolean(getApp().speech); },
    get transcribed() { return Boolean(source?.transcript) && mode() === 'accurate'; },
    get busy() { return Boolean(engine); },
  };
}
