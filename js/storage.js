// Saves everything on this phone (localStorage) and handles backup files.
const DATA_KEY = 'glasses-gym:data';
const ACTIVE_KEY = 'glasses-gym:active';
const PREFS_KEY = 'glasses-gym:prefs';
const PREFS = { sound: true, helped: false }; // helped: has the button been explained?
const FILE_TYPE = 'glasses-gym-backup';
const UNITS = ['kg', 'lb'];

export const LIMITS = {
  sets: { min: 1, max: 20 },
  reps: { min: 1, max: 999 },
  rest: { min: 0, max: 900 },
  weight: { min: 0, max: 999 },
  name: 40,
};

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function sampleWorkout() {
  return {
    id: 'sample',
    name: 'Sample workout',
    exercises: [
      { id: 'sample-1', name: 'Squat', sets: 3, reps: 8, rest: 90 },
      { id: 'sample-2', name: 'Bench press', sets: 3, reps: 10, rest: 60 },
      { id: 'sample-3', name: 'Row', sets: 3, reps: 12, rest: 60 },
    ],
  };
}

export function createStorage(store) {
  function read(key) {
    const raw = store.getItem(key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw);
    } catch {
      store.setItem(`${key}:damaged`, raw); // keep a copy rather than lose it
      return null;
    }
  }

  return {
    loadData() {
      const saved = read(DATA_KEY);
      return saved ? cleanData(saved) : { workouts: [sampleWorkout()], history: [] };
    },
    saveData: (data) => store.setItem(DATA_KEY, JSON.stringify(data)),
    loadActive() {
      const s = read(ACTIVE_KEY);
      return isSession(s) ? s : null;
    },
    saveActive(session) {
      if (session) store.setItem(ACTIVE_KEY, JSON.stringify(session));
      else store.removeItem(ACTIVE_KEY);
    },
    loadPrefs: () => ({ ...PREFS, ...read(PREFS_KEY) }),
    savePrefs: (prefs) => store.setItem(PREFS_KEY, JSON.stringify(prefs)),
    eraseAll() {
      for (const key of [DATA_KEY, ACTIVE_KEY, PREFS_KEY]) {
        store.removeItem(key);
        store.removeItem(`${key}:damaged`);
      }
    },
  };
}

export function toBackup(data, now) {
  return JSON.stringify({ type: FILE_TYPE, version: 1, exportedAt: new Date(now).toISOString(), ...data }, null, 2);
}

/** Reads a backup file. Throws an Error with a readable message if it is not one. */
export function fromBackup(text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (file?.type !== FILE_TYPE || !Array.isArray(file.workouts) || !Array.isArray(file.history)) {
    throw new Error('This is not a Glasses Gym backup file.');
  }
  if (file.version !== 1) throw new Error('This backup was made by a newer version of the app.');
  return cleanData(file);
}

/** Adds a backup to what is already here. Same item in both: the backup wins. */
export function mergeData(current, incoming) {
  const merge = (a, b) => {
    const byId = new Map(a.map((x) => [x.id, x]));
    for (const x of b) byId.set(x.id, x);
    return [...byId.values()];
  };
  const units = current.units ?? incoming.units;
  return {
    ...(units && { units }),
    workouts: merge(current.workouts, incoming.workouts),
    history: merge(current.history, incoming.history).sort((a, b) => b.date - a.date),
  };
}

export function clampNumber(value, { min, max }, fallback = min) {
  const n = Math.round(Number(value));
  return value === '' || value === null || !Number.isFinite(n) ? fallback : Math.min(max, Math.max(min, n));
}

/** Weights go in steps of 0.25, the smallest plates there are. */
export function cleanWeight(value) {
  const n = Math.round(Number(String(value ?? '').replace(',', '.')) * 4) / 4;
  return Number.isFinite(n) ? Math.min(LIMITS.weight.max, Math.max(0, n)) : 0;
}

/** What the glasses get to show: '60 kg', or nothing for bodyweight. */
export const loadText = (exercise, units = 'kg') => (exercise.weight ? `${exercise.weight} ${units}` : '');

export function cleanExercise(e) {
  const weight = cleanWeight(e?.weight);
  return {
    id: cleanId(e?.id),
    name: cleanName(e?.name, 'Exercise'),
    sets: clampNumber(e?.sets, LIMITS.sets, 3),
    reps: clampNumber(e?.reps, LIMITS.reps, 10),
    rest: clampNumber(e?.rest, LIMITS.rest, 60),
    ...(weight && { weight }),
  };
}

export function cleanName(value, fallback) {
  return (typeof value === 'string' ? value.trim().slice(0, LIMITS.name) : '') || fallback;
}

const cleanId = (id) => (typeof id === 'string' && id ? id : newId());
const list = (x) => (Array.isArray(x) ? x.filter((i) => i && typeof i === 'object') : []);
const count = (x) => clampNumber(x, { min: 0, max: 1e6 }, 0);

function cleanData(d) {
  return {
    ...(UNITS.includes(d.units) && { units: d.units }),
    workouts: list(d.workouts).map((w) => ({
      id: cleanId(w.id),
      name: cleanName(w.name, 'Workout'),
      exercises: list(w.exercises).map(cleanExercise),
    })),
    history: list(d.history)
      .filter((h) => Number.isFinite(h.date) && !Number.isNaN(new Date(h.date).getTime()))
      .map((h) => ({
        id: cleanId(h.id),
        name: cleanName(h.name, 'Workout'),
        date: h.date,
        durationMs: Number.isFinite(h.durationMs) ? Math.max(0, h.durationMs) : 0,
        setsDone: count(h.setsDone),
        setsPlanned: count(h.setsPlanned),
        exercises: list(h.exercises).map((e) => ({
          name: cleanName(e.name, 'Exercise'),
          reps: count(e.reps),
          ...(typeof e.load === 'string' && e.load && { load: e.load.slice(0, 12) }),
          setsDone: count(e.setsDone),
          setsPlanned: count(e.setsPlanned),
        })),
      })),
  };
}

function isSession(s) {
  return Boolean(
    s && ['work', 'rest', 'done'].includes(s.phase)
    && Array.isArray(s.exercises) && s.exercises[s.exIndex]
    && Array.isArray(s.setsDone) && s.setsDone.length === s.exercises.length
    && Array.isArray(s.undoStack)
    && (s.phase !== 'rest' || Number.isFinite(s.restEndsAt)),
  );
}
