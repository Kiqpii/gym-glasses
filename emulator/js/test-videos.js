// Plays the drawn clips and presses the buttons in them, in two ways:
// - a demo of an app. Everything is written in advance, also the speech, so it
//   works at once without any download.
// - the "Test videos" menu, which recognises the speech for real and shows the
//   answer key beside what the glasses did.
import { describe, judge, sideOf } from './check.js?v=fa18d77f';

const $ = (id) => document.getElementById(id);
const FOLDER = new URL('../test-videos/clips/', import.meta.url);
/** Every clip exists twice, because not every iPhone can play WebM. */
const TYPE = document.createElement('video').canPlayType('video/webm; codecs="vp9, opus"') ? 'webm' : 'mp4';
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const LATEST_START = 1.5; // seconds of video; nothing is checked or pressed before that

/**
 * open(clip, file)  chooses the app and loads the clip
 * press(kind)       presses the glasses button
 * needsSpeech(), hasSpeech()
 * isLate()          do pictures and speech arrive late (Realistic Halo)?
 * onDemo(state)     'loading', 'playing', 'over', 'failed' or null: no demo
 */
export function createTestVideos({ video, display, open, press, needsSpeech, hasSpeech, isLate, onEnd, onDemo }) {
  let clips = [];
  let clip = null;    // the clip that is loaded now
  let loading = null;
  let opening = false;
  let demos = new Map(); // app folder to { clip, presses, ai } from its manifest
  let run = null;     // { samples, spoken, next, answers }

  const chosen = () => clips.filter((c) => c.app === $('test-app').value);
  const state = (text, name) => { $('test-state').textContent = text; $('test-state').dataset.state = name; };

  function buttons() {
    for (const letter of ['A', 'B']) {
      const button = $(`test-${letter.toLowerCase()}`);
      const one = chosen().find((c) => c.letter === letter);
      button.disabled = !one || Boolean(loading);
      button.textContent = `${letter}: ${one?.title ?? ''}`;
      button.setAttribute('aria-pressed', Boolean(clip) && !clip.demo && clip.id === one?.id);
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
    $('test-result').hidden = !clip || Boolean(clip.demo);
    if (!clip || clip.demo) return;
    $('test-about').textContent = `${clip.title}.${clip.hard ? ` Hard because of: ${clip.hard}.` : ''}`;
    $('test-rows').replaceChildren(...clip.checks.map(row));
  }

  async function start(one) {
    if (loading && !one.demo) return;
    loading = one;
    buttons();
    if (one.demo) onDemo('loading'); else state('Loading the clip…', 'loading');
    try {
      const response = await fetch(new URL(`${one.id}.${TYPE}`, FOLDER));
      if (!response.ok) throw new Error();
      const file = new File([await response.blob()], `${one.id}.${TYPE}`, { type: `video/${TYPE}` });
      if (loading !== one) return; // meanwhile something else was opened
      opening = true;
      const opened = open(one, file); // closes the old video first, which calls close() here
      opening = false;
      clip = one;
      run = null;
      show();
      if (one.demo) onDemo('playing'); else state(waiting(), 'waiting');
      await opened;
    } catch {
      opening = false;
      if (loading !== one) return;
      if (one.demo) onDemo('failed'); else state('This clip could not be loaded.', 'error');
    } finally {
      if (loading === one) loading = null;
      buttons();
    }
  }
  const waiting = () => (needsSpeech() && !hasSpeech()
    ? 'This app needs the speech as text first. If nothing happens, press the button under “Speech”.'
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
    if (clip.demo) { onDemo('over'); return; }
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
        if (!clip.demo) state('Testing…', 'running');
      }
      while (run && run.next < clip.presses.length && time >= clip.presses[run.next].at) press(clip.presses[run.next++].kind);
      if (clip.demo) { if (video.ended) finish(); return; }
      const side = run.sides && time - run.lastSide >= 0.2 ? light() : null;
      if (side) run.lastSide = time;
      run.samples.push({ time, text: display.text, side });
      [...$('test-rows').children].forEach((tr, i) => {
        if (!tr.dataset.result && time > clip.checks[i].until + 0.3) fill(tr, judge(clip.checks[i], run.samples, run.spoken));
      });
    }
    if (video.ended) finish();
  }, 40);

  function demoOf(app) {
    const own = demos.get(app);
    const base = clips.find((c) => (own ? c.id === own.clip : c.app === app && c.letter === 'A'));
    if (!base) return null;
    return own ? { ...base, app, lines: [], presses: own.presses ?? [], ai: own.ai ?? [], demo: true } : { ...base, demo: true };
  }

  let jumpedTo = 0;
  video.addEventListener('seeking', () => { jumpedTo = video.currentTime; });
  video.addEventListener('emptied', () => { jumpedTo = 0; });

  $('test-app').addEventListener('change', buttons);
  for (const letter of ['a', 'b']) $(`test-${letter}`).addEventListener('click', () => start(chosen().find((c) => c.letter === letter.toUpperCase())));
  $('test-close').addEventListener('click', () => { close(); onEnd(); });

  function close() {
    if (!opening) {
      if (loading?.demo) onDemo(null);
      loading = null;
    }
    if (!clip) return;
    if (clip.demo) onDemo(null);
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
      demos = new Map([...names].map(([app, { demo }]) => [app, demo]));
      for (const app of new Set(clips.map((c) => c.app))) $('test-app').append(new Option(names.get(app)?.name ?? app, app));
      buttons();
    },
    get active() { return Boolean(clip); },
    get presses() { return clip?.presses.length ?? 0; },
    hasDemo: (app) => Boolean(demoOf(app)),
    playDemo(app) { return start(demoOf(app)); },
    /** Must the video wait, because the app would hear nothing? */
    get mustWait() { return Boolean(clip) && needsSpeech() && !hasSpeech(); },
    /** The app has started from zero, at this moment of the video. */
    appStarted() {
      if (!clip) return;
      if (clip.demo) {
        // After a jump the demo goes on from there: only later presses are still to come.
        const next = clip.presses.filter(({ at }) => at < jumpedTo - 0.5).length;
        run = { samples: [], spoken: [], next, answers: clip.ai.slice(Math.min(next, clip.ai.length - 1)) };
        onDemo('playing');
        return;
      }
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
      // In a demo people press more often than planned: the last answer then comes again.
      const text = clip?.demo ? (run?.answers.length > 1 ? run.answers.shift() : (run?.answers[0] ?? clip.ai.at(-1))) : run?.answers.shift();
      if (!text) throw new Error('This test video has no more pretend AI answers.');
      return text;
    },
    close,
  };
}
