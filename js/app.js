// Connects the parts: workout logic, display, button and phone screens.
import * as logic from './core/workout.js';
import { screenLines } from './core/screen.js';
import { createPhoneDisplay } from './display/phone-display.js';
import { connectPhoneButton } from './input/phone-button.js';
import { createStorage } from './storage.js';
import { beep, keepAwake, unlockAudioOnTap, vibrate } from './alerts.js';
import { createScreens } from './screens.js';

const $ = (id) => document.getElementById(id);
const storage = createStorage(localStorage);

let data = storage.loadData();
let session = storage.loadActive();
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
  beep();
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
  $('button-label').textContent = { work: 'Finish set', rest: 'Skip rest', done: 'Finished' }[phase];
  $('glasses-button').classList.toggle('is-finished', finished);
  $('button-help').textContent = finished
    ? 'Finished too early? Double press to undo.'
    : `Double press: undo. Hold: ${logic.isLastExercise(session) ? 'finish workout' : 'next exercise'}.`;
  $('train-end').hidden = finished;
  $('train-back').hidden = finished;
  $('train-close').hidden = !finished;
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
    data = next;
    save(() => storage.saveData(data));
  },
  getSession: () => session,
  start(workout) {
    if (session && session.phase !== 'done') {
      if (!confirm('You have an unfinished workout. End it and start this one?')) return;
      update(logic.finish(session, Date.now()));
    }
    session = logic.startSession(workout, Date.now());
    save(() => storage.saveActive(session));
    openTraining();
  },
  resume: openTraining,
  testAlert() {
    beep();
    vibrate();
  },
});

$('train-back').addEventListener('click', () => {
  leaveTraining();
  screens.show('workouts');
});
$('train-end').addEventListener('click', () => {
  if (confirm('End this workout now?')) act(logic.finish, Date.now());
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

navigator.storage?.persist?.().catch(() => {});
navigator.serviceWorker?.register('sw.js').catch(() => {});
