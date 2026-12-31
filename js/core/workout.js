// WORKOUT LOGIC
// Pure functions: no screen, no buttons, no storage, no clock of its own.
// Every function takes the current session and a time in milliseconds, and
// returns a new session. The session is plain data, so it can be saved as JSON.
//
// Session:
//   phase        'work' | 'rest' | 'done'
//   exIndex      exercise the user is on. During rest this is what comes NEXT.
//   setsDone     completed sets for each exercise
//   restEndsAt   timestamp when the rest ends (null unless resting)
//   restEndedAt  timestamp when the last rest ran out by itself
//   undoStack    earlier positions, used by undo

const UNDO_LIMIT = 200;

// A press this soon after a rest runs out was almost certainly meant as
// "skip rest", so it must not count as a finished set.
export const REST_END_GRACE_MS = 600;

export function startSession(workout, now, id = `s${now}`) {
  if (!workout.exercises.length) throw new Error('A workout needs at least one exercise');
  return {
    id,
    workoutName: workout.name,
    // load is optional text, such as '60 kg'
    exercises: workout.exercises.map(({ name, sets, reps, rest, load }) => ({ name, sets, reps, rest, ...(load && { load }) })),
    startedAt: now,
    finishedAt: null,
    phase: 'work',
    exIndex: 0,
    setsDone: workout.exercises.map(() => 0),
    restEndsAt: null,
    restTotalMs: 0,
    restEndedAt: null,
    undoStack: [],
  };
}

/** Single press: finish the set, or skip the rest. */
export function press(session, now) {
  if (session.phase === 'done') return session;

  if (session.phase === 'rest') {
    return { ...remember(session, now), ...working(session.exIndex) };
  }

  if (session.restEndedAt !== null && now < session.restEndedAt + REST_END_GRACE_MS) {
    return session;
  }

  const exercise = session.exercises[session.exIndex];
  const setsDone = session.setsDone.slice();
  setsDone[session.exIndex] += 1;
  const next = { ...remember(session, now), setsDone };

  const exerciseFinished = setsDone[session.exIndex] >= exercise.sets;
  const isLast = session.exIndex === session.exercises.length - 1;
  if (exerciseFinished && isLast) return { ...next, ...done(now) };

  const exIndex = exerciseFinished ? session.exIndex + 1 : session.exIndex;
  const restMs = exercise.rest * 1000;
  if (restMs <= 0) return { ...next, ...working(exIndex) };
  return {
    ...next,
    phase: 'rest',
    exIndex,
    restEndsAt: now + restMs,
    restTotalMs: restMs,
    restEndedAt: null,
  };
}

/** Double press: go back to just before the last button action. */
export function undo(session, now) {
  if (!session.undoStack.length) return session;
  const undoStack = session.undoStack.slice();
  const { restLeftMs, ...before } = undoStack.pop();
  return {
    ...session,
    ...before,
    // An undone rest continues with the time that was left on it.
    restEndsAt: before.phase === 'rest' ? now + restLeftMs : null,
    restEndedAt: null,
    undoStack,
  };
}

/** Long press: go to the next exercise. On the last one, finish the workout. */
export function nextExercise(session, now) {
  if (session.phase === 'done') return session;
  const target = nextIndex(session);
  if (target >= session.exercises.length) return finish(session, now);
  return { ...remember(session, now), ...working(target) };
}

export function isLastExercise(session) {
  return nextIndex(session) >= session.exercises.length;
}

function nextIndex(session) {
  // Resting between two exercises: the next one is already on screen but not
  // started, so go to it instead of jumping over it.
  const betweenExercises = session.phase === 'rest' && session.setsDone[session.exIndex] === 0;
  return betweenExercises ? session.exIndex : session.exIndex + 1;
}

/** End the workout now, whatever is left. */
export function finish(session, now) {
  if (session.phase === 'done') return session;
  return { ...remember(session, now), ...done(now) };
}

/** Call often. Ends the rest once its time has passed. */
export function tick(session, now) {
  if (session.phase !== 'rest' || now < session.restEndsAt) return session;
  return { ...session, ...working(session.exIndex), restEndedAt: now };
}

export function restLeftMs(session, now) {
  if (session.phase !== 'rest') return 0;
  return Math.min(session.restTotalMs, Math.max(0, session.restEndsAt - now));
}

export function summarize(session) {
  return {
    id: session.id,
    name: session.workoutName,
    date: session.startedAt,
    durationMs: Math.max(0, (session.finishedAt ?? session.startedAt) - session.startedAt),
    setsDone: session.setsDone.reduce((a, b) => a + b, 0),
    setsPlanned: session.exercises.reduce((a, e) => a + e.sets, 0),
    exercises: session.exercises.map((e, i) => ({
      name: e.name,
      reps: e.reps,
      ...(e.load && { load: e.load }),
      setsDone: session.setsDone[i],
      setsPlanned: e.sets,
    })),
  };
}

function working(exIndex) {
  return { phase: 'work', exIndex, restEndsAt: null, restTotalMs: 0, restEndedAt: null };
}

function done(now) {
  return { phase: 'done', finishedAt: now, restEndsAt: null, restTotalMs: 0, restEndedAt: null };
}

function remember(session, now) {
  const { phase, exIndex, setsDone, restTotalMs, finishedAt } = session;
  const entry = { phase, exIndex, setsDone, restTotalMs, finishedAt, restLeftMs: restLeftMs(session, now) };
  return { ...session, undoStack: [...session.undoStack, entry].slice(-UNDO_LIMIT) };
}
