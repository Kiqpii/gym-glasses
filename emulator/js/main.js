// Connects the page, the video and the running app.
import { createDisplay } from './display.js';
import { createCamera } from './camera.js';
import { createSound, MIC_RATE } from './sound.js';
import { createRecorder } from './recorder.js';
import { createAi, MODELS } from './ai.js';
import { createAppHost } from './app-host.js';
import { detectObjects } from './detector.js';
import { createSpeech } from './speech/index.js';
import { deleteModels } from './speech/engine.js';
import { deleteAllTranscripts } from './speech/library.js';
import { prepareWebsite } from './offline.js';
import { createTestVideos } from './test-videos.js';
import { createTabs } from './tabs.js';

await prepareWebsite();

const $ = (id) => document.getElementById(id);
const video = $('video');
const PREFS_KEY = 'glasses-emulator:prefs';
const APP_DATA = 'glasses-emulator:app:';
const PASTED_KEY = 'glasses-emulator:pasted';
const PRESSES_KEY = 'glasses-emulator:presses';
const PASTED = 'pasted'; // stands for the pasted code in the list of apps
const APPS_FOLDER = new URL('../apps/', import.meta.url);
const REALISTIC_SPEECH_DELAY = 4.5; // seconds
const DEFAULT_PLACE = { x: 0.36, y: 0.25, size: 0.28 }; // parts of the video's width / height / width

let prefs = { place: DEFAULT_PLACE, round: true, app: null, realistic: false };
try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(PREFS_KEY)) }; } catch { /* first visit */ }
const savePrefs = () => localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));

// ---- Log and messages ----
const MAX_LOG = 500;
function log(kind, text) {
  const list = $('log');
  const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
  const line = document.createElement('li');
  line.className = kind;
  const time = document.createElement('time');
  time.textContent = new Date().toLocaleTimeString([], { hour12: false });
  line.append(time, { app: '', error: 'Error: ', emulator: '' }[kind] + text);
  list.append(line);
  while (list.children.length > MAX_LOG) list.firstElementChild.remove();
  if (atEnd) list.scrollTop = list.scrollHeight;
}
const say = (text) => log('emulator', text);
const tabs = createTabs(document.querySelector('[role=tablist]'));

function notice(text) {
  $('notice').textContent = text;
  $('notice').hidden = !text;
}

// ---- Parts of the simulated glasses ----
const display = createDisplay($('display'));
const sound = createSound(video);
const ai = createAi({ onUsage: showUsage, log: say });
let streaming = false;  // does the app want camera pictures?
let frameBusy = false;  // is it still working on the last one?
let stopAudio = null;
let pictureWaiters = [];

const camera = createCamera(video, $('camera'), (picture) => {
  for (const wake of pictureWaiters.splice(0)) wake();
  sendFrame(picture);
});

async function sendFrame({ bitmap, time }) {
  if (!streaming || frameBusy || !host.running) return;
  frameBusy = true;
  try {
    const copy = await createImageBitmap(bitmap);
    host.emit('frame', { bitmap: copy, time }, [copy]);
  } catch {
    frameBusy = false; // the picture was replaced meanwhile
  }
}

function nextPicture(signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The camera has no picture. Load a video or use your webcam first.')), 4000);
    const done = () => { clearTimeout(timer); resolve(); };
    signal.addEventListener('abort', done);
    pictureWaiters.push(done);
  });
}

// During a test video an app starts without saved data, and never touches the user's.
const TEST_DATA = 'test-video';
const appDataKey = (key) => `${APP_DATA}${tests.active ? TEST_DATA : prefs.app}:${key}`;

const host = createAppHost({
  services: {
    async 'camera.capture'(_, run) {
      if (!camera.current) await nextPicture(run.signal);
      run.signal.throwIfAborted();
      const { bitmap, time } = camera.current;
      return { bitmap: await createImageBitmap(bitmap), time };
    },
    'microphone.record': (seconds, run) => sound.record(seconds, run.signal),
    'speaker.speak'(text) {
      $('spoken').textContent = text;
      tests.spoke(text);
      return sound.speak(text);
    },
    'storage.get'(key) {
      const saved = localStorage.getItem(appDataKey(key));
      return saved === null ? null : JSON.parse(saved);
    },
    'storage.set'({ key, value }) {
      if (value === undefined) throw new Error('storage.set() needs a value');
      localStorage.setItem(appDataKey(key), JSON.stringify(value));
    },
    'storage.remove': (key) => localStorage.removeItem(appDataKey(key)),
    'ai.ask'(request, run) {
      // The replay window counts possible questions, so apps must say they ask.
      if (!mayAsk()) throw new Error('This app may not ask the AI, because its manifest.json does not say "ai": true.');
      if (tests.active) return ai.pretend(() => tests.answer(), run.signal);
      return ai.ask(request, run.signal);
    },
    'ai.detectObjects': (bitmap) => detectObjects(bitmap, () => say('Loading the object model. The first time takes a few seconds.')),
  },

  onSend(name, data, run) {
    switch (name) {
      case 'display.show':
        display.show(data);
        $('display').setAttribute('aria-label', `Display: ${display.text}`);
        break;
      case 'log': log('app', data); break;
      case 'camera.stream':
        streaming = data;
        if (data && camera.current) sendFrame(camera.current);
        break;
      case 'camera.frameDone': frameBusy = false; break;
      case 'speaker.stop': sound.stopSpeaking(); break;
      case 'microphone.stream':
        stopAudio?.();
        stopAudio = null;
        if (data) startAudio(run);
        break;
      default:
    }
  },

  onStop() {
    speech.appStopped();
    streaming = false;
    frameBusy = false;
    stopAudio?.();
    stopAudio = null;
    pictureWaiters = [];
    sound.stopSpeaking();
    ai.reset();
    display.clear();
    $('display').setAttribute('aria-label', 'Display: empty');
  },

  onStarted() {
    speech.appReady();
    beginReplay();
    tests.appStarted();
  },

  onCrash(message, line) {
    const file = prefs.app === PASTED ? 'pasted code' : 'app.js';
    const where = line ? ` (${file}, line ${line})` : '';
    stopReplay('the app stopped');
    log('error', message + where);
    appState(`The app stopped: ${message}${where}`, true);
  },
});

async function startAudio(run) {
  try {
    const stop = await sound.listen((samples) => run.emit('audio', { samples, sampleRate: MIC_RATE }));
    if (run.signal.aborted) stop();
    else stopAudio = stop;
  } catch (error) {
    log('error', error.message);
  }
}

// ---- Apps ----
const apps = new Map();

const speech = createSpeech({
  video,
  sound,
  say,
  deliver(text) {
    if (!host.running) return;
    say(`Heard: ${text}`);
    host.emit('speech.text', text);
  },
  /** On real glasses the text of a voice comes late. Measured with the accurate model, see SPEECH.md. */
  lag: () => (prefs.realistic ? REALISTIC_SPEECH_DELAY : 0),
  getApp() {
    if (prefs.app === PASTED) return { speech: /\bspeech\b/.test(pastedCode()) };
    return apps.get(prefs.app) ?? {};
  },
  hold() { video.pause(); enablePlayer(false); },
  /** After transcribing, the video starts again so that the app hears all of it. */
  release(restart) {
    if ($('stage').hidden) return;
    enablePlayer(true);
    if (restart) { video.currentTime = 0; resetForJump(); }
    if (restart && tests.active) tabs.show('tests');
    video.play().catch(() => {});
  },
});

const tests = createTestVideos({
  video,
  display,
  press,
  needsSpeech: () => speech.needed,
  hasSpeech: () => speech.transcribed,
  isLate: () => prefs.realistic,
  open(clip, file) {
    prefs.app = clip.app;
    $('app').value = clip.app;
    savePrefs();
    return openFile(file);
  },
  onEnd() {
    if (!$('stage').hidden) { closeSource(); $('stage').hidden = true; $('empty').hidden = false; enablePlayer(false); }
    startApp();
  },
});

function appState(text, bad = false) {
  $('app-state').textContent = text;
  $('app-state').classList.toggle('is-bad', bad);
}

async function loadApps() {
  const get = async (path) => {
    const response = await fetch(new URL(path, APPS_FOLDER), { cache: 'no-cache' });
    if (!response.ok) throw new Error(`apps/${path} was not found`);
    try { return await response.json(); } catch { throw new Error(`apps/${path} is not valid JSON`); }
  };
  const folders = await get('index.json');
  await Promise.all(folders.map(async (folder) => {
    apps.set(folder, null); // keeps the order of the list
    try {
      apps.set(folder, await get(`${folder}/manifest.json`));
    } catch (error) {
      apps.delete(folder);
      log('error', error.message);
    }
  }));
  const groups = new Map(); // in the order of index.json
  for (const [folder, { name, solves, group = 'Other' }] of apps) {
    if (!groups.has(group)) {
      const box = document.createElement('optgroup');
      box.label = group;
      groups.set(group, box);
      $('app').append(box);
    }
    groups.get(group).append(new Option(solves ? `${name}: ${solves}` : name, folder));
  }
  if (localStorage.getItem(PASTED_KEY)) addPasted();
  if (!apps.has(prefs.app)) prefs.app = apps.keys().next().value;
  $('app').value = prefs.app;
}

function addPasted() {
  if (apps.has(PASTED)) return;
  apps.set(PASTED, { name: 'Pasted code', description: 'The code you pasted below. It is saved in this browser only.' });
  $('app').append(new Option('Pasted code', PASTED));
}
const pastedCode = () => localStorage.getItem(PASTED_KEY) ?? '';
/** Can the chosen app ask the AI, which costs money? */
const mayAsk = () => (prefs.app === PASTED ? /\bask\b/.test(pastedCode()) : apps.get(prefs.app)?.ai === true);

$('code').value = pastedCode();
$('run-code').addEventListener('click', () => {
  const code = $('code').value;
  if (!code.trim()) { appState('Paste some app code first.', true); return; }
  if (code !== pastedCode()) clearAppData(PASTED); // another app must not find the last one's data
  localStorage.setItem(PASTED_KEY, code);
  addPasted();
  $('app').value = PASTED;
  prefs.app = PASTED;
  savePrefs();
  startApp();
  speech.appChanged();
});

function stopApp() {
  clearTimeout(resetTimer);
  host.stop();
}
function startApp(reason) {
  stopApp();
  if (replay && !replay.starting) stopReplay('the app was restarted');
  if (!prefs.app) return;
  const { name, description, solves, source } = apps.get(prefs.app);
  $('app-about').textContent = description;
  $('app-solves').hidden = !solves;
  $('app-complaint').textContent = solves ?? '';
  $('app-source').hidden = !source;
  if (source) $('app-source').href = source;
  appState('Running');
  say(`${name} started${reason ? ` (${reason})` : ''}.`);
  speech.jumped(video.currentTime);
  if (tests.active) clearAppData(TEST_DATA);
  // The number makes the browser fetch the newest version of the app.
  host.start(prefs.app === PASTED
    ? { code: pastedCode() }
    : { url: new URL(`${prefs.app}/app.js?v=${Date.now()}`, APPS_FOLDER).href });
}

$('app').addEventListener('change', () => { if (tests.active) tests.close(); prefs.app = $('app').value; savePrefs(); startApp(); speech.appChanged(); });
$('restart-app').addEventListener('click', () => startApp('restarted'));

// ---- Clean reset when the video jumps ----
let resetTimer = null;
let preparing = false;

function resetForJump() {
  if (preparing) return;
  if (replay && !replay.starting) stopReplay('the video was moved');
  stopApp();
  camera.reset();
  appState('Waiting for the video…');
  const tryStart = () => {
    if (video.seeking) resetTimer = setTimeout(tryStart, 100);
    else startApp('video moved');
  };
  resetTimer = setTimeout(tryStart, 250); // one reset for a whole drag of the slider
}
video.addEventListener('seeking', resetForJump);

// ---- Video ----
let fileUrl = null;
let webcam = null;

function closeSource() {
  recorder.stop();
  stopReplay('another video was opened');
  speech.closed();
  endRecordingPresses();
  stopApp();
  tests.close();
  camera.reset();
  video.pause();
  for (const track of webcam?.getTracks() ?? []) track.stop();
  webcam = null;
  video.srcObject = null;
  video.removeAttribute('src');
  if (fileUrl) URL.revokeObjectURL(fileUrl);
  fileUrl = null;
}

function waitFor(...events) {
  return new Promise((resolve, reject) => {
    const stop = new AbortController();
    const { signal } = stop;
    for (const name of events) video.addEventListener(name, () => { stop.abort(); resolve(); }, { signal });
    video.addEventListener('error', () => { stop.abort(); reject(new Error('video')); }, { signal });
  });
}

let loadNumber = 0;
async function openSource(attach, failure, file = null) {
  const mine = ++loadNumber;
  notice('');
  sound.unlock().catch(() => {});
  closeSource();
  preparing = true;
  try {
    const ready = waitFor('loadeddata');
    attach();
    await ready;
    if (!video.videoWidth) throw new Error('no picture');
    if (video.duration === Infinity && !webcam) {
      // Recordings made in a browser do not say how long they are: find out.
      const jumped = waitFor('seeked');
      video.currentTime = 1e7;
      await jumped;
      const back = waitFor('seeked');
      video.currentTime = 0;
      await back;
    }
  } catch {
    if (mine !== loadNumber) return;
    closeSource();
    $('stage').hidden = true;
    $('empty').hidden = false;
    enablePlayer(false);
    notice(failure);
    startApp();
    return;
  } finally {
    if (mine === loadNumber) preparing = false;
  }
  if (mine !== loadNumber) return;
  $('empty').hidden = true;
  $('stage').hidden = false;
  enablePlayer(true);
  layout();
  startApp('new video');
  const wait = await speech.opened({ file, webcam: Boolean(webcam) });
  if (mine !== loadNumber) return;
  if (tests.mustWait) tabs.show('speech-panel'); // there is the button, or the progress
  else if (!wait) video.play().catch(() => {});
}

function enablePlayer(on) {
  $('play').disabled = !on;
  $('restart').disabled = !on;
  $('seek').disabled = !on || Boolean(webcam);
  $('record').disabled = !on;
  showScript();
}

function openFile(file) {
  return openSource(() => {
    fileUrl = URL.createObjectURL(file);
    video.src = fileUrl;
  }, `This browser cannot play "${file.name}". iPhone videos often work in Safari or in Chrome on a Mac. Otherwise convert the video to MP4 (H.264) first.`, file);
}

$('file').addEventListener('change', () => {
  const [file] = $('file').files;
  if (file) openFile(file);
  $('file').value = '';
});
$('webcam').addEventListener('click', async () => {
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
  } catch (error) {
    notice(error.name === 'NotAllowedError'
      ? 'The browser may not use your webcam. Allow it with the icon in the address bar, then try again.'
      : 'No webcam could be opened.');
    return;
  }
  openSource(() => {
    webcam = stream;
    video.srcObject = stream;
  }, 'The webcam gave no picture.');
});

// Drop a file anywhere on the page.
document.addEventListener('dragover', (e) => { e.preventDefault(); $('view').classList.add('is-drop'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('view').classList.remove('is-drop'); });
document.addEventListener('drop', (e) => {
  e.preventDefault();
  $('view').classList.remove('is-drop');
  const [file] = e.dataTransfer.files;
  if (file) openFile(file);
});

$('clear-transcripts').addEventListener('click', async () => { await deleteAllTranscripts(); say('Saved transcripts were deleted from this browser.'); });
$('delete-model').addEventListener('click', async () => { await deleteModels(); say('The speech model was deleted from this browser.'); });

function togglePlay() {
  if ($('play').disabled) return;
  if (video.paused) video.play().catch(() => {});
  else video.pause();
}
const showPlay = () => { $('play').textContent = video.paused ? 'Play' : 'Pause'; };
video.addEventListener('play', showPlay);
video.addEventListener('pause', showPlay);
$('play').addEventListener('click', togglePlay);
$('restart').addEventListener('click', () => {
  if (webcam) { camera.reset(); startApp('restarted'); }
  else { video.currentTime = 0; resetForJump(); }
  video.play().catch(() => {});
});
$('seek').addEventListener('input', () => {
  if (Number.isFinite(video.duration)) video.currentTime = ($('seek').value / 1000) * video.duration;
});
$('mute').addEventListener('click', () => {
  const on = $('mute').getAttribute('aria-pressed') !== 'true';
  $('mute').setAttribute('aria-pressed', on);
  $('mute').textContent = on ? 'Unmute' : 'Mute';
  sound.setMuted(on);
});

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function showTime() {
  const { currentTime, duration } = video;
  if (webcam) { $('time').textContent = 'Live'; return; }
  const total = Number.isFinite(duration) ? duration : 0;
  $('time').textContent = `${clock(currentTime)} / ${clock(total)}`;
  if (total && !video.seeking) $('seek').value = (currentTime / total) * 1000;
}
for (const name of ['timeupdate', 'durationchange', 'seeked', 'loadeddata', 'emptied']) video.addEventListener(name, showTime);

// ---- Size and place of the video and the display ----
function layout() {
  if ($('stage').hidden) return;
  const { clientWidth, clientHeight } = $('view');
  const scale = Math.min(clientWidth / video.videoWidth, clientHeight / video.videoHeight);
  $('stage').style.width = `${video.videoWidth * scale}px`;
  $('stage').style.height = `${video.videoHeight * scale}px`;
  place();
}
new ResizeObserver(layout).observe($('view'));
video.addEventListener('resize', layout);

/** Keeps the display inside the video. */
function place(change = {}) {
  const aspect = video.videoWidth / video.videoHeight || 1;
  const next = { ...prefs.place, ...change };
  next.size = Math.min(1, 1 / aspect, Math.max(0.06, next.size));
  next.x = Math.min(1 - next.size, Math.max(0, next.x));
  next.y = Math.min(1 - next.size * aspect, Math.max(0, next.y));
  prefs.place = next;
  const { style } = $('overlay');
  style.left = `${next.x * 100}%`;
  style.top = `${next.y * 100}%`;
  style.width = `${next.size * 100}%`;
}

$('overlay').addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const resizing = e.target === $('resize');
  const from = { ...prefs.place, px: e.clientX, py: e.clientY };
  const { width, height } = $('stage').getBoundingClientRect();
  $('overlay').setPointerCapture(e.pointerId);
  const move = (m) => {
    const dx = (m.clientX - from.px) / width;
    const dy = (m.clientY - from.py) / height;
    if (resizing) place({ size: from.size + Math.max(dx, dy * (height / width)) });
    else place({ x: from.x + dx, y: from.y + dy });
  };
  const end = () => {
    $('overlay').removeEventListener('pointermove', move);
    savePrefs();
  };
  $('overlay').addEventListener('pointermove', move);
  $('overlay').addEventListener('lostpointercapture', end, { once: true });
});
$('overlay').addEventListener('keydown', (e) => {
  const { x, y, size } = prefs.place;
  const change = {
    ArrowLeft: { x: x - 0.01 }, ArrowRight: { x: x + 0.01 }, ArrowUp: { y: y - 0.01 }, ArrowDown: { y: y + 0.01 },
    '+': { size: size + 0.01 }, '=': { size: size + 0.01 }, '-': { size: size - 0.01 },
  }[e.key];
  if (!change) return;
  e.preventDefault();
  place(change);
  savePrefs();
});

// ---- Glasses button ----
function press(kind) {
  sound.unlock().catch(() => {});
  if (!host.running) return;
  ai.buttonPressed();
  host.emit(`button.${kind}`);
  remember({ kind });
}

/** What people near the wearer say: each line is one sentence. */
function hear(text) {
  if (!host.running) return;
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    say(`Someone says: ${line}`);
    host.emit('speech.text', line);
    remember({ kind: 'speech', text: line });
  }
}
function sayIt() {
  hear($('heard').value);
  $('heard').value = '';
}
$('say').addEventListener('click', sayIt);
$('heard').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sayIt(); }
});

// ---- Record and replay button presses ----
let script = []; // [{ time, kind, text? }]: seconds in the video
try { script = JSON.parse(localStorage.getItem(PRESSES_KEY)) ?? []; } catch { /* none yet */ }
let recordingPresses = false;
let replay = null; // { next, starting, timer }

function remember(event) {
  if (!recordingPresses || replay) return;
  script.push({ time: video.currentTime, ...event });
  showScript();
}

function showScript() {
  const ready = !$('play').disabled && !webcam; // a webcam has no fixed time
  $('record-presses').disabled = !ready || Boolean(replay);
  $('record-presses').setAttribute('aria-pressed', recordingPresses);
  $('record-presses').textContent = recordingPresses ? 'Stop recording presses' : 'Record presses';
  $('replay-presses').disabled = !replay && (!ready || recordingPresses || !script.length);
  $('replay-presses').textContent = replay ? 'Stop replay' : 'Replay presses';
  const count = `${script.length} recorded`;
  $('script-info').textContent = replay ? `Replaying ${replay.next} of ${script.length}` : count;
}

function endRecordingPresses() {
  if (!recordingPresses) return;
  recordingPresses = false;
  script.sort((a, b) => a.time - b.time);
  localStorage.setItem(PRESSES_KEY, JSON.stringify(script));
  showScript();
}
$('record-presses').addEventListener('click', () => {
  if (recordingPresses) { endRecordingPresses(); return; }
  script = [];
  recordingPresses = true;
  showScript();
});

$('replay-presses').addEventListener('click', () => {
  if (replay) { stopReplay('you stopped it'); return; }
  const presses = script.filter(({ kind }) => kind !== 'speech').length;
  const spoken = script.length - presses;
  $('replay-what').textContent = `The video starts again from the beginning. Then ${presses} button ${presses === 1 ? 'press' : 'presses'}${spoken ? ` and ${spoken} spoken ${spoken === 1 ? 'line' : 'lines'}` : ''} will be repeated at the same moments.`;
  // Each press allows at most one question.
  $('replay-ai').textContent = mayAsk() && presses
    ? `Possible AI questions: up to ${presses}. They cost money.`
    : 'Possible AI questions: 0. This is free.';
  $('replay').returnValue = 'cancel';
  $('replay').showModal();
});
$('replay').addEventListener('close', () => {
  if ($('replay').returnValue !== 'start' || $('play').disabled || webcam) return;
  replay = { next: 0, starting: true, timer: null };
  showScript();
  video.pause();
  video.currentTime = 0;
  resetForJump();
});

/** Called when an app has started. Only then can it receive presses. */
function beginReplay() {
  if (!replay?.starting) return;
  replay.starting = false;
  video.play().catch(() => {});
  replay.timer = setInterval(() => {
    while (replay && replay.next < script.length && video.currentTime >= script[replay.next].time) {
      const { kind, text } = script[replay.next];
      replay.next += 1;
      if (kind === 'speech') hear(text); else press(kind);
      showScript();
    }
    if (replay && replay.next >= script.length) stopReplay();
  }, 30);
}

function stopReplay(reason) {
  if (!replay) return;
  clearInterval(replay.timer);
  replay = null;
  say(reason ? `Replay stopped: ${reason}.` : 'Replay finished.');
  showScript();
}
for (const b of document.querySelectorAll('[data-press]')) b.addEventListener('click', () => press(b.dataset.press));
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('settings').open) return;
  if (e.target.closest('input[type=password], select, textarea') || $('replay').open) return;
  const kind = { 1: 'single', 2: 'double', 3: 'long' }[e.key];
  if (kind) press(kind);
  else if (e.key === ' ' && !e.target.closest('button, input, a, summary')) { e.preventDefault(); togglePlay(); }
});

// ---- Camera, microphone and speaker choices ----
function configureCamera() {
  const { realistic } = prefs;
  display.setPixel(realistic);
  $('realistic').checked = realistic;
  const size = $('cam-size').value;
  const full = size === 'full' && !realistic;
  $('cam-size').disabled = realistic;
  $('cam-fps').disabled = full || realistic;
  $('cam-delay').disabled = full || realistic;
  $('cam-note').hidden = !full && !realistic;
  $('cam-note').textContent = realistic
    ? `640 × 480, 1 picture per second, 1 second late, pixel letters. Speech reaches the app ${REALISTIC_SPEECH_DELAY} seconds late. The camera speed is an estimate: Brilliant Labs does not publish it. The letters are similar to the real ones, not the same.`
    : 'Full quality sends the whole video picture at full speed, without delay.';
  if (realistic) { camera.configure({ width: 640, height: 480, full: false, fps: 1, delay: 1000 }); return; }
  const [width, height] = full ? [640, 480] : size.split('x').map(Number);
  camera.configure({ width, height, full, fps: Number($('cam-fps').value), delay: Number($('cam-delay').value) });
}
for (const id of ['cam-size', 'cam-fps', 'cam-delay']) $(id).addEventListener('change', configureCamera);
$('realistic').addEventListener('change', () => { prefs.realistic = $('realistic').checked; savePrefs(); configureCamera(); });
configureCamera(); // some browsers remember the choices after a reload

$('mic-source').value = 'video';
$('mic-source').addEventListener('change', async () => {
  notice('');
  try {
    await sound.setSource($('mic-source').value);
  } catch {
    notice('The microphone could not be used. Allow it with the icon in the address bar, then try again.');
    $('mic-source').value = sound.source;
  }
});
$('speech').checked = true;
$('speech').addEventListener('change', () => sound.setSpeech($('speech').checked));

// ---- Recording ----
let recordTimer = null;
let recordingUrl = null;
function showRecording() {
  $('record').classList.toggle('is-on', recorder.recording);
  $('record').textContent = recorder.recording ? `Stop recording ${clock(recorder.seconds)}` : 'Record';
  if (!recorder.recording) clearInterval(recordTimer);
}
const recorder = createRecorder({
  video,
  display,
  getPlace: () => prefs.place,
  getAudioTracks: () => sound.recordTracks,
  onError: (error) => notice(`Recording failed: ${error.message}`),
  onDone(blob, extension) {
    showRecording();
    if (!blob.size) { notice('The recording is empty. Try again.'); return; }
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    recordingUrl = URL.createObjectURL(blob);
    const now = new Date();
    const two = (n) => String(n).padStart(2, '0');
    $('download').href = recordingUrl;
    $('download').download = `glasses-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}.${extension}`;
    $('download').hidden = false;
    say(`Recording ready (${(blob.size / 1e6).toFixed(1)} MB). Click Download recording to save it.`);
  },
});
$('record').addEventListener('click', () => {
  if (recorder.recording) { recorder.stop(); showRecording(); return; }
  sound.unlock().catch(() => {});
  $('download').hidden = true;
  try {
    recorder.start();
  } catch (error) {
    notice(`This browser cannot record: ${error.message}`);
    return;
  }
  recordTimer = setInterval(showRecording, 500);
  showRecording();
});

// ---- Log buttons ----
$('clear-log').addEventListener('click', () => $('log').replaceChildren());
$('copy-log').addEventListener('click', async () => {
  const text = [...$('log').children].map((li) => `${li.firstChild.textContent} ${li.lastChild.textContent}`).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    $('copy-log').textContent = 'Copied';
  } catch {
    $('copy-log').textContent = 'Not allowed';
  }
  setTimeout(() => { $('copy-log').textContent = 'Copy'; }, 1500);
});

// ---- Settings ----
function showUsage({ calls, dollars }) {
  const cost = dollars && dollars < 0.01 ? 'less than $0.01' : `about $${dollars.toFixed(2)}`;
  $('usage').textContent = `AI questions: ${calls}`;
  $('usage-detail').textContent = `${calls} (${cost})`;
}
for (const [id, { name }] of Object.entries(MODELS)) $('model').append(new Option(name, id));

$('open-settings').addEventListener('click', () => {
  const { key, model } = ai.settings();
  $('key').value = key;
  $('model').value = model;
  $('round').checked = display.round;
  $('settings').returnValue = 'cancel';
  $('settings').showModal();
});
$('settings').addEventListener('close', () => {
  if ($('settings').returnValue === 'save') {
    ai.save({ key: $('key').value, model: $('model').value });
    prefs.round = $('round').checked;
    savePrefs();
    applyRound();
  }
  $('key').value = '';
});
// The Enter key in a field means Save, not the first button of the form.
$('key').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); $('save-settings').click(); }
});
$('forget-key').addEventListener('click', () => { ai.forgetKey(); $('key').value = ''; say('Your API key was deleted from this browser.'); });
$('reset-usage').addEventListener('click', () => ai.resetUsage());
$('reset-place').addEventListener('click', () => { place(DEFAULT_PLACE); savePrefs(); });
function clearAppData(app) {
  const start = app ? `${APP_DATA}${app}:` : APP_DATA;
  for (const key of Object.keys(localStorage)) if (key.startsWith(start)) localStorage.removeItem(key);
}
$('clear-storage').addEventListener('click', () => {
  clearAppData();
  say('Saved app data was cleared.');
});

function applyRound() {
  display.setRound(prefs.round);
  $('overlay').classList.toggle('is-round', prefs.round);
}

// ---- Start ----
applyRound();
showUsage(ai.usage());
showScript();
place();
try {
  await loadApps();
  await tests.load(apps).catch(() => log('error', 'The list of test videos could not be loaded.'));
  startApp();
  document.documentElement.dataset.ready = 'yes';
} catch (error) {
  log('error', error.message);
  notice(`The list of apps could not be loaded: ${error.message}`);
}
