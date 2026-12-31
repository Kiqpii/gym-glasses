// Decides WHAT the glasses say. Pure: session in, up to 4 lines of text out.
// HOW the lines are drawn is the display's job (see js/display/).
import { restLeftMs, summarize } from './workout.js';

/** @returns {{text: string, role: 'title'|'main'|'info'|'timer'|'go'}[]} */
export function screenLines(session, now) {
  if (session.phase === 'done') {
    const s = summarize(session);
    const count = s.exercises.filter((e) => e.setsDone > 0).length;
    return [
      { text: 'DONE!', role: 'timer' },
      { text: `${s.setsDone}/${s.setsPlanned} sets`, role: 'main' },
      { text: formatDuration(s.durationMs), role: 'main' },
      { text: `${count} ${count === 1 ? 'exercise' : 'exercises'}`, role: 'info' },
    ];
  }

  const exercise = session.exercises[session.exIndex];
  const set = Math.min(session.setsDone[session.exIndex] + 1, exercise.sets);
  const resting = session.phase === 'rest';
  return [
    { text: exercise.name, role: 'title' },
    { text: `${resting ? 'Next: set' : 'Set'} ${set}/${exercise.sets}`, role: 'main' },
    { text: target(exercise), role: resting ? 'info' : 'main' },
    resting
      ? { text: formatClock(restLeftMs(session, now)), role: 'timer' }
      : { text: 'GO', role: 'go' },
  ];
}

/** '8 reps', or '8 × 60 kg' when the exercise has a weight. */
const target = ({ reps, load }) => (load ? `${reps} × ${load}` : `${reps} ${reps === 1 ? 'rep' : 'reps'}`);

export function formatClock(ms) {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function formatDuration(ms) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return `${Math.floor(ms / 1000)} sec`;
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
