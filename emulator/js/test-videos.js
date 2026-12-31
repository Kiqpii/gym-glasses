// The "Test videos" menu: plays a drawn clip, presses the buttons in it, and
// shows the answer key beside what the glasses really did.
import { describe, judge, sideOf } from './check.js';

const $ = (id) => document.getElementById(id);
const FOLDER = new URL('../test-videos/clips/', import.meta.url);
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const LATEST_START = 1.5; // seconds of video; nothing is checked or pressed before that

/**
 * open(clip, file)  chooses the app and loads the clip
 * press(kind)       presses the glasses button
 * needsSpeech(), hasSpeech()
 * isLate()          do pictures and speech arrive late (Realistic Halo)?
 */
export function createTestVideos({ video, display, open, press, needsSpeech, hasSpeech, isLate, onEnd }) {
  let clips = [];
  let clip = null;    // the clip that is loaded now
  let loading = null;
  let run = null;     // { samples, spoken, next, answers }

  const chosen = () => clips.filter((c) => c.app === $('test-app').value);
  const state = (text, name) => { $('test-state').textContent = text; $('test-state').dataset.state = name; };

  function buttons() {
    for (const letter of ['A', 'B']) {
      const button = $(`test-${letter.toLowerCase()}`);
      const one = chosen().find((c) => c.letter === letter);
      button.disabled = !one || Boolean(loading);
      button.textContent = `${letter}: ${one?.title ?? ''}`;
      button.setAttribute('aria-pressed', Boolean(clip) && clip === one);
    }
  }

  function row(check) {
    const tr = document.createElement('tr');
    const cell = (text) => { const td = document.createElement('td'); td.textContent = text; tr.append(td); return td; };
    const when = document.createElement('button');
    when.className = 'link';
    when.textContent = `${clock(check.from)}–${clock(check.until)}`;
    when.title = 'Go to this moment. The test then has to start again.';
    when.addEventListener('click', () => { video.currentTime = Math.max(0, check.from - 1); });
    cell('').append(when);
    cell(describe(check));
    cell('');
    cell('');
    return tr;
  }

  function fill(tr, { pass, actual }) {
    tr.children[2].textContent = actual;
    tr.children[3].textContent = pass ? 'Pass' : 'Fail';
    tr.dataset.result = pass ? 'pass' : 'fail';
  }

  function show() {
    $('test-result').hidden = !clip;
    if (!clip) return;
    $('test-about').textContent = `${clip.title}.${clip.hard ? ` Hard because of: ${clip.hard}.` : ''}`;
    $('test-rows').replaceChildren(...clip.checks.map(row));
  }

  async function start(one) {
    if (loading) return;
    loading = one;
    buttons();
    state('Loading the clip…', 'loading');
    try {
      const response = await fetch(new URL(`${one.id}.webm`, FOLDER));
      if (!response.ok) throw new Error();
      const file = new File([await response.blob()], `${one.id}.webm`, { type: 'video/webm' });
      const opened = open(one, file); // closes the old video first, which calls close() here
      clip = one;
      run = null;
      show();
      state(waiting(), 'waiting');
      await opened;
    } catch {
      state('This clip could not be loaded.', 'error');
    } finally {
      loading = null;
      buttons();
    }
  }
  const waiting = () => (needsSpeech() && !hasSpeech()
    ? 'This app needs the speech as text first. If nothing happens, press the button under “Speech in the video”.'
    : `Ready. Press Play.${isLate() ? ' Realistic Halo is on: everything comes later than the answer key expects, so some checks can fail.' : ''}`);

  function light() {
    const { width, height } = display.canvas;
    const { data } = display.canvas.getContext('2d').getImageData(0, 0, width, height);
    let sum = 0;
    let across = 0;
    for (let i = 0; i < data.length; i += 16) { // every fourth pixel is enough
      const bright = data[i] + data[i + 1] + data[i + 2];
      sum += bright;
      across += bright * ((i / 4) % width);
    }
    return sum ? sideOf(across / sum / width) : null;
  }

  function finish() {
    const mine = run;
    run = null;
    const results = clip.checks.map((check) => judge(check, mine.samples, mine.spoken));
    [...$('test-rows').children].forEach((tr, i) => fill(tr, results[i]));
    const passed = results.filter((r) => r.pass).length;
    state(`${passed} of ${results.length} passed.${mine.speech ? '' : ' The speech was not turned into text, so this says nothing about the app.'}`, 'done');
    $('test-state').dataset.pass = passed === results.length;
  }

  setInterval(() => {
    if (!run || video.seeking) return;
    const time = video.currentTime;
    if (!video.paused) {
      if (!run.samples.length) {
        run.speech = !needsSpeech() || hasSpeech(); // a saved transcript arrives after the app has started
        state('Testing…', 'running');
      }
      while (run && run.next < clip.presses.length && time >= clip.presses[run.next].at) press(clip.presses[run.next++].kind);
      const side = run.sides && time - run.lastSide >= 0.2 ? light() : null;
      if (side) run.lastSide = time;
      run.samples.push({ time, text: display.text, side });
      [...$('test-rows').children].forEach((tr, i) => {
        if (!tr.dataset.result && time > clip.checks[i].until + 0.3) fill(tr, judge(clip.checks[i], run.samples, run.spoken));
      });
    }
    if (video.ended) finish();
  }, 40);

  let jumpedTo = 0;
  video.addEventListener('seeking', () => { jumpedTo = video.currentTime; });
  video.addEventListener('emptied', () => { jumpedTo = 0; });

  $('test-app').addEventListener('change', buttons);
  for (const letter of ['a', 'b']) $(`test-${letter}`).addEventListener('click', () => start(chosen().find((c) => c.letter === letter.toUpperCase())));
  $('test-close').addEventListener('click', () => { close(); onEnd(); });

  function close() {
    if (!clip) return;
    clip = null;
    run = null;
    show();
    buttons();
    state('', '');
  }

  return {
    /** names: Map of app folder to its manifest */
    async load(names) {
      const response = await fetch(new URL('clips.json', FOLDER), { cache: 'no-cache' });
      clips = await response.json();
      for (const app of new Set(clips.map((c) => c.app))) $('test-app').append(new Option(names.get(app)?.name ?? app, app));
      buttons();
    },
    get active() { return Boolean(clip); },
    /** Must the video wait, because the app would hear nothing? */
    get mustWait() { return Boolean(clip) && needsSpeech() && !hasSpeech(); },
    /** The app has started from zero, at this moment of the video. */
    appStarted() {
      if (!clip) return;
      // On a slow computer the video plays on while the app starts, so look where the jump went.
      if (jumpedTo > 0.5 || video.currentTime > LATEST_START) {
        run = null;
        state('The video was moved. Press Restart to test again.', 'moved');
        return;
      }
      run = { samples: [], spoken: [], next: 0, answers: [...clip.ai], lastSide: -1, sides: clip.checks.some((c) => c.where) };
      show();
      state(waiting(), 'waiting');
    },
    spoke(text) { run?.spoken.push({ time: video.currentTime, text }); },
    /** The pretend AI. During a test video the real one is never asked. */
    answer() {
      const text = run?.answers.shift();
      if (!text) throw new Error('This test video has no more pretend AI answers.');
      return text;
    },
    close,
  };
}
