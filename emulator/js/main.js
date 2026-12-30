// Connects the page, the video and the running app.
import { createDisplay } from './display.js';
import { createCamera } from './camera.js';
import { createSound, MIC_RATE } from './sound.js';
import { createRecorder } from './recorder.js';
import { createAi, MODELS } from './ai.js';
import { createAppHost } from './app-host.js';
import { detectObjects } from './detector.js';

const $ = (id) => document.getElementById(id);
const video = $('video');
const PREFS_KEY = 'glasses-emulator:prefs';
const APP_DATA = 'glasses-emulator:app:';
const APPS_FOLDER = new URL('../apps/', import.meta.url);
const DEFAULT_PLACE = { x: 0.36, y: 0.25, size: 0.28 }; // parts of the video's width / height / width

let prefs = { place: DEFAULT_PLACE, round: true, app: null };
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

const appDataKey = (key) => `${APP_DATA}${prefs.app}:${key}`;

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
    'ai.ask': (request, run) => ai.ask(request, run.signal),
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

  onCrash(message, line) {
    const where = line ? ` (app.js, line ${line})` : '';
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
  for (const [folder, { name }] of apps) $('app').append(new Option(name, folder));
  if (!apps.has(prefs.app)) prefs.app = apps.keys().next().value;
  $('app').value = prefs.app;
}

function stopApp() {
  clearTimeout(resetTimer);
  host.stop();
}
function startApp(reason) {
  stopApp();
  if (!prefs.app) return;
  const { name, description } = apps.get(prefs.app);
  $('app-about').textContent = description;
  appState('Running');
  say(`${name} started${reason ? ` (${reason})` : ''}.`);
  // The number makes the browser fetch the newest version of the app.
  host.start(new URL(`${prefs.app}/app.js?v=${Date.now()}`, APPS_FOLDER).href);
}

$('app').addEventListener('change', () => { prefs.app = $('app').value; savePrefs(); startApp(); });
$('restart-app').addEventListener('click', () => startApp('restarted'));

// ---- Clean reset when the video jumps ----
let resetTimer = null;
let preparing = false;

function resetForJump() {
  if (preparing) return;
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
  stopApp();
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
async function openSource(attach, failure) {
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
  video.play().catch(() => {});
}

function enablePlayer(on) {
  $('play').disabled = !on;
  $('restart').disabled = !on;
  $('seek').disabled = !on || Boolean(webcam);
  $('record').disabled = !on;
}

function openFile(file) {
  openSource(() => {
    fileUrl = URL.createObjectURL(file);
    video.src = fileUrl;
  }, `This browser cannot play "${file.name}". iPhone videos often work in Safari or in Chrome on a Mac. Otherwise convert the video to MP4 (H.264) first.`);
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
}
for (const b of document.querySelectorAll('[data-press]')) b.addEventListener('click', () => press(b.dataset.press));
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('settings').open) return;
  if (e.target.closest('input[type=password], select')) return;
  const kind = { 1: 'single', 2: 'double', 3: 'long' }[e.key];
  if (kind) press(kind);
  else if (e.key === ' ' && !e.target.closest('button, input, a')) { e.preventDefault(); togglePlay(); }
});

// ---- Camera, microphone and speaker choices ----
function configureCamera() {
  const size = $('cam-size').value;
  const full = size === 'full';
  $('cam-fps').disabled = full;
  $('cam-delay').disabled = full;
  $('cam-note').hidden = !full;
  const [width, height] = full ? [640, 480] : size.split('x').map(Number);
  camera.configure({ width, height, full, fps: Number($('cam-fps').value), delay: Number($('cam-delay').value) });
}
for (const id of ['cam-size', 'cam-fps', 'cam-delay']) $(id).addEventListener('change', configureCamera);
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
$('clear-storage').addEventListener('click', () => {
  for (const key of Object.keys(localStorage)) if (key.startsWith(APP_DATA)) localStorage.removeItem(key);
  say('Saved app data was cleared.');
});

function applyRound() {
  display.setRound(prefs.round);
  $('overlay').classList.toggle('is-round', prefs.round);
}

// ---- Start ----
applyRound();
showUsage(ai.usage());
place();
try {
  await loadApps();
  startApp();
} catch (error) {
  log('error', error.message);
  notice(`The list of apps could not be loaded: ${error.message}`);
}
