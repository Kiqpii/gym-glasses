// Small sums for the phone screens. Pure: data in, numbers out.
const SECONDS_PER_SET = 40; // a guess: lifting, putting the weight down, walking

/** Roughly how long a workout takes, in minutes. */
export function estimateMinutes({ exercises }) {
  const sets = exercises.reduce((sum, e) => sum + e.sets * (SECONDS_PER_SET + e.rest), 0);
  const lastRest = exercises.at(-1)?.rest ?? 0; // nobody rests after the last set
  return Math.max(1, Math.round((sets - lastRest) / 60));
}

/** The seven days of this week, Monday first: [{ date, trained, isToday }] */
export function thisWeek(history, now) {
  const today = new Date(now);
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  const trained = new Set(history.map((h) => new Date(h.date).toDateString()));
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return { date, trained: trained.has(date.toDateString()), isToday: date.toDateString() === today.toDateString() };
  });
}

/** Totals of the last 30 days. */
export function lastMonth(history, now) {
  const recent = history.filter((h) => h.date > now - 30 * 24 * 3600 * 1000);
  return {
    workouts: recent.length,
    sets: recent.reduce((sum, h) => sum + h.setsDone, 0),
    durationMs: recent.reduce((sum, h) => sum + h.durationMs, 0),
  };
}
