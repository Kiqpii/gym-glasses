// Connects the parts: workout logic, display, button and phone screens.
import * as logic from './core/workout.js';
import { screenLines } from './core/screen.js';
import { createPhoneDisplay } from './display/phone-display.js';
import { connectPhoneButton } from './input/phone-button.js';
import { createStorage, loadText } from './storage.js';
import { beep, keepAwake, unlockAudioOnTap, vibrate } from './alerts.js';
import { ask, hideToast } from './dialogs.js';
import { createScreens } from './screens.js';

const $ = (id) => document.getElementById(id);
const storage = createStorage(localStorage);

let data = storage.loadData();
let session = storage.loadActive();
let prefs = storage.loadPrefs();
let training = false; // is the glasses screen open?

function save(action) {
  try {
    action();
    $('save-error').hidden = true;
  } catch {
    $('save-error').hidden = false;
  }
}

// ---- The two parts to replace for real glasses ----
const display = createPhoneDisplay($('glasses'));
connectPhoneButton($('glasses-button'), {
  onSingle: (at) => act(logic.press, at),
  onDouble: (at) => act(logic.undo, at),
  onLong: (at) => act(logic.nextExercise, at),
});
// ---------------------------------------------------

function act(action, at) {
  if (!session) return;
  update(logic.tick(session, at));
  update(action(session, at));
  keepAwake(session.phase !== 'done');
}

function update(next) {
  if (next === session) return;
  const restEnded = session?.phase === 'rest' && next.phase === 'work' && next.restEndedAt !== null;
  session = next;
  save(() => storage.saveActive(session));
  recordHistory();
  render();
  if (restEnded) alertRestEnded();
}

function alertRestEnded() {
  if (training) display.flash();
  if (prefs.sound) beep();
  vibrate();
}

/** A finished workout is saved at once, and taken out again if it is undone. */
function recordHistory() {
  const others = data.history.filter((h) => h.id !== session.id);
  const summary = logic.summarize(session);
  const history = session.phase === 'done' && summary.setsDone > 0 ? [summary, ...others] : others;
  if (history.length === data.history.length && session.phase !== 'done') return;
  data = { ...data, history };
  save(() => storage.saveData(data));
}

function render() {
  if (!training || !session) return;
  const { phase } = session;
  const finished = phase === 'done';
  display.show(screenLines(session, Date.now()));
  $('button-label').textContent = { work: 'Finish set', rest: 'Skip rest', done: 'Press twice to undo' }[phase];
  $('glasses-button').classList.toggle('is-finished', finished);
  $('help-hold').textContent = logic.isLastExercise(session) ? 'Finish workout' : 'Next exercise';
  $('button-help').hidden = finished;
  $('screen-train').classList.toggle('is-finished', finished);
  showProgress();
  $('train-end').hidden = finished;
  $('train-back').hidden = finished;
  $('train-close').hidden = !finished;
  $('train-close').textContent = logic.summarize(session).setsDone ? 'Save and close' : 'Close';
}

/** One bar for each exercise, one piece for each set. */
let progressShown = '';
function showProgress() {
  const { exercises, setsDone, exIndex, phase } = session;
  const key = JSON.stringify([setsDone, exIndex, phase, exercises.map((e) => e.sets)]);
  if (key === progressShown) return;
  progressShown = key;
  $('progress').replaceChildren(...exercises.map(({ sets }, at) => {
    const bar = document.createElement('li');
    bar.style.flex = sets;
    bar.append(...Array.from({ length: Math.max(sets, setsDone[at]) }, (_, set) => {
      const piece = document.createElement('i');
      if (set < setsDone[at]) piece.className = 'is-done';
      else if (at === exIndex && set === setsDone[at] && phase !== 'done') piece.className = 'is-now';
      return piece;
    }));
    return bar;
  }));
}

function openTraining() {
  training = true;
  screens.show('train');
  render();
  keepAwake(session.phase !== 'done');
}

function leaveTraining() {
  training = false;
  display.clear();
  keepAwake(false);
}

const screens = createScreens({
  getData: () => data,
  setData(next) {
    hideToast(); // its undo belongs to the change before this one
    data = next;
    save(() => storage.saveData(data));
  },
  getPrefs: () => prefs,
  setPrefs(change) {
    prefs = { ...prefs, ...change };
    save(() => storage.savePrefs(prefs));
  },
  getSession: () => session,
  async start(workout) {
    if (session && session.phase !== 'done') {
      if (!(await ask('End your other workout?', `“${session.workoutName}” is not finished. What you did so far stays in your history.`, 'End it and start this one'))) return;
      if (session) update(logic.finish(session, Date.now()));
    }
    const exercises = workout.exercises.map((e) => ({ ...e, load: loadText(e, data.units) }));
    session = logic.startSession({ ...workout, exercises }, Date.now());
    save(() => storage.saveActive(session));
    openTraining();
  },
  resume: openTraining,
  testAlert() {
    beep();
    vibrate();
  },
  eraseAll() {
    session = null;
    storage.eraseAll();
    data = storage.loadData();
    prefs = storage.loadPrefs();
  },
});

$('train-back').addEventListener('click', () => {
  leaveTraining();
  screens.show('workouts');
});
$('train-end').addEventListener('click', async () => {
  const done = logic.summarize(session).setsDone;
  const text = done ? 'The sets you finished are saved in your history.' : 'You have not finished a set yet, so nothing will be saved.';
  if (await ask('End this workout?', text, 'End workout', { no: 'Keep going' })) act(logic.finish, Date.now());
});
$('train-close').addEventListener('click', () => {
  leaveTraining();
  const saved = logic.summarize(session).setsDone > 0;
  session = null;
  save(() => storage.saveActive(null));
  screens.show(saved ? 'history' : 'workouts');
});

function heartbeat() {
  if (!session) return;
  update(logic.tick(session, Date.now()));
  render();
  screens.showResume();
}
setInterval(heartbeat, 200);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  heartbeat();
  if (training && session) keepAwake(session.phase !== 'done');
});

unlockAudioOnTap();
if (session) openTraining();
else screens.show('workouts');
if (!prefs.helped && !session) screens.showHelp();

navigator.storage?.persist?.().catch(() => {});
navigator.serviceWorker?.register('sw.js').catch(() => {});
