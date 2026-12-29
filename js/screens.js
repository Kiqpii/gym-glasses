// The phone screens: workout list, editor, history and backup.
import { formatDuration } from './core/screen.js';
import {
  LIMITS, clampNumber, cleanName, fromBackup, mergeData, newId, toBackup,
} from './storage.js';

const $ = (id) => document.getElementById(id);
const TABS = ['workouts', 'history', 'data'];

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

export function createScreens(app) {
  let editingId = null;

  function show(name) {
    for (const screen of document.querySelectorAll('.screen')) screen.hidden = screen.id !== `screen-${name}`;
    $('tabs').hidden = !TABS.includes(name);
    for (const tab of document.querySelectorAll('#tabs button')) {
      if (tab.dataset.tab === name) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    }
    if (name === 'workouts') renderWorkouts();
    if (name === 'edit') renderEditor();
    if (name === 'history') renderHistory();
    if (name === 'data') $('data-message').hidden = true;
    window.scrollTo(0, 0);
  }

  // ---- Workouts ----
  function renderWorkouts() {
    $('resume').hidden = !app.getSession();
    const { workouts } = app.getData();
    $('workout-list').replaceChildren(...workouts.map((w) => {
      const start = el('button', { className: 'btn btn-main', textContent: 'Start', disabled: !w.exercises.length });
      const edit = el('button', { className: 'btn', textContent: 'Edit' });
      start.addEventListener('click', () => app.start(w));
      edit.addEventListener('click', () => { editingId = w.id; show('edit'); });
      const names = w.exercises.map((e) => e.name).join(', ') || 'No exercises yet. Tap Edit to add some.';
      return el('section', { className: 'card' },
        el('h2', { textContent: w.name }), el('p', { textContent: names }),
        el('div', { className: 'row' }, start, edit));
    }));
  }

  $('resume').addEventListener('click', () => app.resume());
  $('new-workout').addEventListener('click', () => {
    const workout = { id: newId(), name: 'New workout', exercises: [newExercise()] };
    const data = app.getData();
    app.setData({ ...data, workouts: [...data.workouts, workout] });
    editingId = workout.id;
    show('edit');
  });

  // ---- Editor ----
  const newExercise = () => ({ id: newId(), name: 'New exercise', sets: 3, reps: 10, rest: 60 });
  const current = () => app.getData().workouts.find((w) => w.id === editingId);

  function change(patch) {
    const data = app.getData();
    app.setData({ ...data, workouts: data.workouts.map((w) => (w.id === editingId ? { ...w, ...patch } : w)) });
  }
  function changeExercise(id, patch) {
    change({ exercises: current().exercises.map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  }

  function renderEditor() {
    const { name, exercises } = current();
    $('workout-name').value = name;
    $('exercise-list').replaceChildren(...exercises.map((e, i) => exerciseCard(e, i, exercises.length)));
  }

  function exerciseCard(e, index, total) {
    const name = el('input', { type: 'text', value: e.name, maxLength: LIMITS.name, autocomplete: 'off' });
    bindText(name, 'Exercise', (value) => changeExercise(e.id, { name: value }));

    const number = (label, key) => {
      const input = el('input', { type: 'text', inputMode: 'numeric', value: e[key], autocomplete: 'off' });
      let last = e[key];
      const store = () => {
        last = clampNumber(input.value.trim(), LIMITS[key], last);
        changeExercise(e.id, { [key]: last });
      };
      input.addEventListener('focus', () => input.select());
      input.addEventListener('input', store);
      input.addEventListener('change', () => { store(); input.value = last; });
      return el('label', { className: 'field' }, label, input);
    };

    const button = (text, label, disabled, onClick) => {
      const b = el('button', { className: 'btn', textContent: text, disabled });
      b.setAttribute('aria-label', `${label} ${e.name}`);
      b.addEventListener('click', onClick);
      return b;
    };
    const move = (by) => () => {
      const list = current().exercises.slice();
      list.splice(index + by, 0, ...list.splice(index, 1));
      change({ exercises: list });
      renderEditor();
    };
    const remove = button('Delete', 'Delete', false, () => {
      const { name: now } = current().exercises.find((x) => x.id === e.id);
      if (!confirm(`Delete "${now}"?`)) return;
      change({ exercises: current().exercises.filter((x) => x.id !== e.id) });
      renderEditor();
    });
    remove.classList.add('btn-danger');

    return el('section', { className: 'card' },
      el('label', { className: 'field' }, 'Exercise', name),
      el('div', { className: 'numbers' }, number('Sets', 'sets'), number('Reps', 'reps'), number('Rest (sec)', 'rest')),
      el('div', { className: 'row' },
        button('Up', 'Move up', index === 0, move(-1)),
        button('Down', 'Move down', index === total - 1, move(1)),
        remove));
  }

  function bindText(input, fallback, store) {
    input.addEventListener('input', () => store(cleanName(input.value, fallback)));
    input.addEventListener('change', () => { input.value = cleanName(input.value, fallback); });
  }

  bindText($('workout-name'), 'Workout', (name) => change({ name }));
  $('edit-back').addEventListener('click', () => show('workouts'));
  $('add-exercise').addEventListener('click', () => {
    change({ exercises: [...current().exercises, newExercise()] });
    renderEditor();
    const input = $('exercise-list').lastElementChild.querySelector('input');
    input.focus();
    input.select();
  });
  $('delete-workout').addEventListener('click', () => {
    if (!confirm(`Delete the workout "${current().name}"? Your history stays.`)) return;
    const data = app.getData();
    app.setData({ ...data, workouts: data.workouts.filter((w) => w.id !== editingId) });
    show('workouts');
  });

  // ---- History ----
  function renderHistory() {
    const { history } = app.getData();
    if (!history.length) {
      $('history-list').replaceChildren(el('p', { className: 'hint', textContent: 'Finished workouts will show up here.' }));
      return;
    }
    $('history-list').replaceChildren(...history.map((h) => {
      const date = new Date(h.date).toLocaleString(undefined, {
        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
      });
      const rows = h.exercises.map((e) => el('li', {},
        el('span', { textContent: e.name }),
        el('span', { textContent: `${e.setsDone}/${e.setsPlanned} sets` })));
      return el('section', { className: 'card' },
        el('h2', { textContent: h.name }),
        el('p', { textContent: `${date}. ${formatDuration(h.durationMs)}, ${h.setsDone}/${h.setsPlanned} sets.` }),
        el('ul', {}, ...rows));
    }));
  }

  // ---- Backup ----
  function message(text) {
    $('data-message').textContent = text;
    $('data-message').hidden = false;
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
    message(`Exported ${name}. Look in your Downloads.`);
  });

  $('import').addEventListener('change', async () => {
    const [file] = $('import').files;
    if (!file) return;
    try {
      const incoming = fromBackup(await file.text());
      app.setData(mergeData(app.getData(), incoming));
      message(`Imported ${incoming.workouts.length} workouts and ${incoming.history.length} past workouts.`);
    } catch (error) {
      message(error.message);
    }
    $('import').value = '';
  });
  $('test-alert').addEventListener('click', () => app.testAlert());

  for (const tab of document.querySelectorAll('#tabs button')) {
    tab.addEventListener('click', () => show(tab.dataset.tab));
  }

  return { show };
}
