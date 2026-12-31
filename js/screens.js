// The phone screens: workout list, editor, history and settings.
import { formatClock, formatDuration, screenLines } from './core/screen.js';
import { estimateMinutes, lastMonth, thisWeek } from './core/stats.js';
import { ask, toast } from './dialogs.js';
import { NAMES, TEMPLATES } from './templates.js';
import {
  LIMITS, clampNumber, cleanName, cleanWeight, fromBackup, loadText, mergeData, newId, toBackup,
} from './storage.js';

const $ = (id) => document.getElementById(id);
const TABS = ['workouts', 'history', 'settings'];
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function icon(name) {
  const SVG = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'i');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

/** A button that shows only a picture needs words for screen readers. */
function iconButton(name, label, onClick, props = {}) {
  const button = el('button', { className: 'btn', type: 'button', ...props }, icon(name));
  button.setAttribute('aria-label', label);
  button.title = label;
  button.addEventListener('click', onClick);
  return button;
}

export function createScreens(app) {
  let editingId = null;
  let shown = null;

  function show(name) {
    shown = name;
    for (const screen of document.querySelectorAll('.screen')) screen.hidden = screen.id !== `screen-${name}`;
    $('tabs').hidden = !TABS.includes(name);
    for (const tab of document.querySelectorAll('#tabs button')) {
      if (tab.dataset.tab === name) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    }
    if (name === 'workouts') renderWorkouts();
    if (name === 'edit') renderEditor();
    if (name === 'history') renderHistory();
    if (name === 'settings') renderSettings();
    window.scrollTo(0, 0);
  }

  // ---- Workouts ----
  /** Called often: the card of an unfinished workout counts its rest down. */
  function showResume() {
    if (shown !== 'workouts') return;
    const session = app.getSession();
    $('resume').hidden = !session;
    if (!session) return;
    const [exercise, set, , last] = screenLines(session, Date.now());
    $('resume-name').textContent = session.workoutName;
    $('resume-where').textContent = session.phase === 'done' ? 'Finished' : `${exercise.text}, ${set.text.toLowerCase()}${session.phase === 'rest' ? `, rest ${last.text}` : ''}`;
  }

  function renderWeek() {
    $('week').replaceChildren(...thisWeek(app.getData().history, Date.now()).map(({ date, trained, isToday }) => {
      const day = el('li', { textContent: date.toLocaleDateString(undefined, { weekday: 'narrow' }) });
      day.classList.toggle('is-trained', trained);
      day.classList.toggle('is-today', isToday);
      day.append(el('span', { className: 'visually-hidden', textContent: `${date.toLocaleDateString(undefined, { weekday: 'long' })}: ${trained ? 'trained' : 'no workout'}` }));
      return day;
    }));
  }

  function renderWorkouts() {
    showResume();
    renderWeek();
    const { workouts } = app.getData();
    if (!workouts.length) {
      $('workout-list').replaceChildren(el('div', { className: 'empty' }, icon('gym'), el('h2', { textContent: 'No workouts yet' }), el('p', { className: 'soft', textContent: 'Start from a ready-made one, or build your own.' })));
      return;
    }
    $('workout-list').replaceChildren(...workouts.map((w) => {
      const sets = w.exercises.reduce((sum, e) => sum + e.sets, 0);
      const start = el('button', { className: 'btn btn-main', disabled: !sets }, icon('play'), 'Start');
      start.setAttribute('aria-label', `Start ${w.name}`);
      start.addEventListener('click', () => app.start(w));
      return el('section', { className: 'card' },
        el('h2', { textContent: w.name }),
        el('p', { className: 'facts', textContent: sets ? `${plural(sets, 'set')}, about ${estimateMinutes(w)} min` : 'Empty' }),
        el('p', { textContent: w.exercises.map((e) => e.name).join(', ') || 'Add an exercise before you start.' }),
        el('div', { className: 'row' }, start, iconButton('pencil', `Edit ${w.name}`, () => edit(w.id))));
    }));
  }

  function edit(id) {
    editingId = id;
    show('edit');
  }

  function addWorkout(name, exercises, after = null) {
    const data = app.getData();
    const workout = { id: newId(), name, exercises: exercises.map((e) => ({ ...e, id: newId() })) };
    const workouts = [...data.workouts];
    workouts.splice(after ? workouts.findIndex((w) => w.id === after) + 1 : workouts.length, 0, workout);
    app.setData({ ...data, workouts });
    edit(workout.id);
  }

  $('resume').addEventListener('click', () => app.resume());
  $('new-workout').addEventListener('click', () => $('pick').showModal());
  $('template-list').replaceChildren(...[...TEMPLATES, { name: 'Empty', about: 'Build your own from zero', exercises: [] }].map((t) => {
    const button = el('button', { className: 'template', type: 'button' }, el('strong', { textContent: t.name }), el('span', { textContent: t.about }));
    button.addEventListener('click', () => {
      $('pick').close();
      addWorkout(t.exercises.length ? t.name : 'My workout', t.exercises.length ? t.exercises : [newExercise()]);
      if (!t.exercises.length) openExercise($('exercise-list').lastElementChild);
    });
    return button;
  }));

  // ---- Editor ----
  const newExercise = () => ({ id: newId(), name: 'New exercise', sets: 3, reps: 10, rest: 60 });
  const current = () => app.getData().workouts.find((w) => w.id === editingId);
  $('exercise-names').append(...NAMES.map((name) => el('option', { value: name })));

  function change(patch) {
    const data = app.getData();
    app.setData({ ...data, workouts: data.workouts.map((w) => (w.id === editingId ? { ...w, ...patch } : w)) });
    renderSum();
  }
  function changeExercise(id, patch) {
    change({ exercises: current().exercises.map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  }
  function renderSum() {
    const { exercises } = current();
    const sets = exercises.reduce((sum, e) => sum + e.sets, 0);
    $('edit-sum').textContent = sets ? `${plural(exercises.length, 'exercise')}, ${plural(sets, 'set')}, about ${estimateMinutes(current())} min` : 'No exercises yet.';
  }

  function renderEditor(open = null) {
    const { name, exercises } = current();
    $('workout-name').value = name;
    renderSum();
    $('exercise-list').replaceChildren(...exercises.map((e, i) => exerciseCard(e, i, exercises.length, e.id === open)));
  }

  function openExercise(card) {
    card.open = true;
    const input = card.querySelector('input');
    input.focus();
    input.select();
  }

  const restText = (s) => (s ? `${formatClock(s * 1000)} rest` : 'no rest');
  function exerciseCard(e, index, total, open) {
    const units = () => app.getData().units ?? 'kg';
    const title = el('strong');
    const facts = el('span', { className: 'soft' });
    const now = () => current().exercises.find((x) => x.id === e.id);
    const showFacts = () => {
      const x = now();
      title.textContent = x.name;
      facts.textContent = [`${x.sets} × ${x.reps}`, loadText(x, units()), restText(x.rest)].filter(Boolean).join(', ');
    };
    const update = (patch) => { changeExercise(e.id, patch); showFacts(); };

    const name = el('input', { type: 'text', value: e.name, maxLength: LIMITS.name, autocomplete: 'off' });
    name.setAttribute('list', 'exercise-names');
    bindText(name, 'Exercise', (value) => update({ name: value }));

    const stepper = (label, key, step, clean) => {
      const input = el('input', { type: 'text', inputMode: key === 'weight' ? 'decimal' : 'numeric', autocomplete: 'off' });
      let last = e[key] ?? 0;
      const fill = () => { input.value = key === 'weight' && !last ? '–' : last; };
      const store = (value) => { last = clean(value, last); update({ [key]: last }); };
      const by = (sign) => () => {
        // 47 seconds plus one step is 60, not 62.
        store(sign > 0 ? (Math.floor(last / step) + 1) * step : (Math.ceil(last / step) - 1) * step);
        fill();
      };
      fill();
      input.addEventListener('focus', () => { if (!last) input.value = ''; input.select(); });
      input.addEventListener('input', () => store(input.value.trim()));
      input.addEventListener('blur', fill);
      input.setAttribute('aria-label', label);
      return el('div', { className: 'stepper' }, label, el('div', {},
        iconButton('minus', `Less: ${label}`, by(-1), { className: '' }), input,
        iconButton('plus', `More: ${label}`, by(1), { className: '' })));
    };
    const whole = (key) => (value, last) => clampNumber(value, LIMITS[key], last);

    const move = (by) => () => {
      const list = [...current().exercises];
      list.splice(index + by, 0, ...list.splice(index, 1));
      change({ exercises: list });
      renderEditor(e.id);
      const arrow = $('exercise-list').children[index + by].querySelector(by < 0 ? '.go-up' : '.go-down');
      (arrow.disabled ? arrow.parentElement.querySelector('button:enabled') : arrow)?.focus();
    };
    const remove = () => {
      const before = app.getData();
      const gone = now().name;
      change({ exercises: current().exercises.filter((x) => x.id !== e.id) });
      renderEditor();
      toast(`Deleted ${gone}`, () => { app.setData(before); if (shown === 'edit') renderEditor(e.id); else show(shown); });
    };

    const card = el('details', { className: 'exercise', open },
      el('summary', {}, el('span', {}, title, facts), icon('chevron')),
      el('div', { className: 'inside' },
        el('label', { className: 'field' }, 'Exercise', name),
        el('div', { className: 'steppers' },
          stepper('Sets', 'sets', 1, whole('sets')), stepper('Reps', 'reps', 1, whole('reps')),
          stepper(`Weight (${units()})`, 'weight', 2.5, cleanWeight), stepper('Rest (seconds)', 'rest', 15, whole('rest'))),
        el('div', { className: 'tools' },
          el('span', {},
            iconButton('up', `Move ${e.name} up`, move(-1), { className: 'btn go-up', disabled: index === 0 }),
            iconButton('down', `Move ${e.name} down`, move(1), { className: 'btn go-down', disabled: index === total - 1 })),
          iconButton('trash', `Delete ${e.name}`, remove, { className: 'btn is-danger' }))));
    showFacts();
    return card;
  }

  function bindText(input, fallback, store) {
    input.addEventListener('input', () => store(cleanName(input.value, fallback)));
    input.addEventListener('change', () => { input.value = cleanName(input.value, fallback); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); }); // closes the phone's keyboard
  }

  bindText($('workout-name'), 'Workout', (name) => change({ name }));
  $('edit-back').addEventListener('click', () => show('workouts'));
  $('add-exercise').addEventListener('click', () => {
    const exercise = newExercise();
    change({ exercises: [...current().exercises, exercise] });
    renderEditor(exercise.id);
    openExercise($('exercise-list').lastElementChild);
  });
  $('copy-workout').addEventListener('click', () => {
    const { name, exercises } = current();
    addWorkout(cleanName(`Copy of ${name}`), exercises, editingId);
    toast('Duplicated. You are editing the copy.');
  });
  $('delete-workout').addEventListener('click', () => {
    const before = app.getData();
    const { name } = current();
    app.setData({ ...before, workouts: before.workouts.filter((w) => w.id !== editingId) });
    show('workouts');
    toast(`Deleted ${name}`, () => { app.setData(before); show('workouts'); });
  });

  // ---- History ----
  function renderHistory() {
    const { history } = app.getData();
    $('totals').hidden = !history.length;
    if (!history.length) {
      $('history-list').replaceChildren(el('div', { className: 'empty' }, icon('history'),
        el('h2', { textContent: 'Nothing here yet' }), el('p', { className: 'soft', textContent: 'Every workout you finish is saved here, with its date, time and sets.' })));
      return;
    }
    const month = lastMonth(history, Date.now());
    $('totals').replaceChildren(...[
      [month.workouts === 1 ? 'workout in 30 days' : 'workouts in 30 days', month.workouts],
      [month.sets === 1 ? 'set done' : 'sets done', month.sets],
      ['spent training', month.durationMs < 3600000 ? formatDuration(month.durationMs) : `${(month.durationMs / 3600000).toFixed(1)} h`],
    ].map(([label, value]) => el('div', {}, el('dt', { textContent: label }), el('dd', { textContent: value }))));
    $('history-list').replaceChildren(...history.map(pastWorkout));
  }

  function pastWorkout(h) {
    const thisYear = new Date(h.date).getFullYear() === new Date().getFullYear();
    const date = new Date(h.date).toLocaleString(undefined, {
      weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...(!thisYear && { year: 'numeric' }),
    });
    const rows = h.exercises.map((e) => el('li', {},
      el('span', { textContent: e.name }),
      el('span', { textContent: `${e.setsDone}/${e.setsPlanned} × ${e.reps}${e.load ? `, ${e.load}` : ''}` })));
    const remove = () => {
      const before = app.getData();
      app.setData({ ...before, history: before.history.filter((x) => x.id !== h.id) });
      renderHistory();
      toast(`Deleted ${h.name}`, () => { app.setData(before); if (shown === 'history') renderHistory(); });
    };
    return el('details', { className: 'exercise past' },
      el('summary', {}, el('span', {}, el('strong', { textContent: h.name }), el('span', { className: 'soft', textContent: date }), el('br'),
        el('span', { className: 'soft', textContent: `${formatDuration(h.durationMs)}, ${h.setsDone} of ${plural(h.setsPlanned, 'set')}` })), icon('chevron')),
      el('div', { className: 'inside' }, el('ul', {}, ...rows),
        el('div', { className: 'tools' }, el('span'), iconButton('trash', `Delete ${h.name}, ${date}`, remove, { className: 'btn is-danger' }))));
  }

  // ---- Settings ----
  function renderSettings() {
    $('data-message').hidden = true;
    $('sound').checked = app.getPrefs().sound;
    document.querySelector(`[name=units][value=${app.getData().units ?? 'kg'}]`).checked = true;
  }
  $('sound').addEventListener('change', () => app.setPrefs({ sound: $('sound').checked }));
  for (const choice of document.querySelectorAll('[name=units]')) {
    choice.addEventListener('change', () => app.setData({ ...app.getData(), units: choice.value }));
  }
  $('test-alert').addEventListener('click', () => {
    app.testAlert();
    toast(app.getPrefs().sound ? 'This is how a rest ends.' : 'This is the beep. It is switched off for your workouts.');
  });

  function showHelp() {
    if (!$('help').open) $('help').showModal();
  }
  $('help').addEventListener('close', () => app.setPrefs({ helped: true }));
  $('show-help').addEventListener('click', showHelp);

  function message(text, bad = false) {
    $('data-message').textContent = text;
    $('data-message').hidden = false;
    $('data-message').classList.toggle('is-bad', bad);
    $('data-message').scrollIntoView({ block: 'nearest' });
  }

  $('export').addEventListener('click', async () => {
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    const name = `glasses-gym-${day}.json`;
    const file = new File([toBackup(app.getData(), now.getTime())], name, { type: 'application/json' });
    // Home-screen apps on iPhone save files best through the share sheet.
    const isApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
    if (isApple && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    const link = el('a', { href: url, download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    message(`Saved ${name}. Look in your Downloads.`);
  });

  $('import').addEventListener('change', async () => {
    const [file] = $('import').files;
    if (!file) return;
    try {
      const incoming = fromBackup(await file.text());
      app.setData(mergeData(app.getData(), incoming));
      renderSettings();
      message(`Loaded ${plural(incoming.workouts.length, 'workout')} and ${plural(incoming.history.length, 'past workout')}.`);
    } catch (error) {
      message(error.message, true);
    }
    $('import').value = '';
  });
  $('erase').addEventListener('click', async () => {
    const sure = await ask('Delete everything?', 'All your workouts, your history and your settings on this phone will be gone. This cannot be undone.', 'Delete everything', { danger: true });
    if (!sure) return;
    app.eraseAll();
    show('workouts');
    toast('Everything was deleted.');
  });

  for (const tab of document.querySelectorAll('#tabs button')) {
    tab.addEventListener('click', () => show(tab.dataset.tab));
  }

  return { show, showResume, showHelp };
}
