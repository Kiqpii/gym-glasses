// Counts sets and times the rest. It follows the same rules as the phone app
// (js/core/workout.js); a test compares the two.

// Your workout: change it here. rest is in seconds.
const WORKOUT = [
  { name: 'Squat', sets: 3, reps: 8, rest: 90 },
  { name: 'Bench press', sets: 3, reps: 10, rest: 60 },
  { name: 'Row', sets: 3, reps: 12, rest: 60 },
];
const GRACE = 600;                // ms: a press just after a rest ended was meant to skip it
const FORGET = 6 * 60 * 60000;    // an unfinished workout older than this is not continued

const YELLOW = '#ffd400';
const GREEN = '#53e08a';
const SOFT = '#c0c0c0';

export default async function (glasses) {
  const { display, button, speaker, timers, storage } = glasses;
  const fresh = () => ({ plan: JSON.stringify(WORKOUT), phase: 'work', at: 0, done: WORKOUT.map(() => 0), restEnds: 0, restEnded: 0, began: Date.now(), ended: 0, undo: [] });

  let now = await storage.get('workout');
  if (now?.plan !== JSON.stringify(WORKOUT) || now.phase === 'done' || Date.now() - now.began > FORGET) now = fresh();
  let flash = 0; // how many times the display still blinks

  // ---- Rules ----
  const remember = () => {
    const { phase, at, done, restEnds } = now;
    now.undo = [...now.undo.slice(-99), { phase, at, done: [...done], left: restEnds - Date.now() }];
  };
  const work = (at) => Object.assign(now, { phase: 'work', at, restEnded: 0 });
  const finish = () => Object.assign(now, { phase: 'done', ended: Date.now() });

  function press() {
    if (now.phase === 'done') { now = fresh(); return; }
    if (now.phase === 'rest') { remember(); work(now.at); return; }
    if (Date.now() < now.restEnded + GRACE) return;
    remember();
    now.done[now.at] += 1;
    const { sets, rest } = WORKOUT[now.at];
    const complete = now.done[now.at] >= sets;
    if (complete && now.at === WORKOUT.length - 1) { finish(); return; }
    work(complete ? now.at + 1 : now.at);
    if (rest > 0) Object.assign(now, { phase: 'rest', restEnds: Date.now() + rest * 1000 });
  }

  function undo() {
    const before = now.undo.pop();
    if (!before) return;
    const { left, ...rest } = before;
    Object.assign(now, rest, { restEnds: Date.now() + left, restEnded: 0 }); // a rest goes on with the time it had
  }

  function next() {
    if (now.phase === 'done') return;
    remember();
    // Resting between two exercises: the next one is on the display already, but not started.
    const waiting = now.phase === 'rest' && now.done[now.at] === 0;
    const to = waiting ? now.at : now.at + 1;
    if (to < WORKOUT.length) work(to); else finish();
  }

  // ---- Display ----
  const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  function draw() {
    display.clear();
    if (flash % 2) display.circle(128, 128, 126, { color: YELLOW, lineWidth: 12 });
    if (now.phase === 'done') {
      const sum = (list) => list.reduce((a, b) => a + b, 0);
      display.textBox('DONE!', 48, 54, 160, 52, { size: 46, color: GREEN });
      display.textBox(`${sum(now.done)}/${sum(WORKOUT.map((e) => e.sets))} sets`, 36, 110, 184, 40, { size: 34 });
      display.textBox(clock(now.ended - now.began), 48, 152, 160, 30, { size: 26 });
      display.textBox('Press: again', 58, 184, 140, 24, { size: 20, color: SOFT });
      display.show();
      return;
    }
    const { name, sets, reps } = WORKOUT[now.at];
    const set = `${Math.min(now.done[now.at] + 1, sets)}/${sets}`;
    const resting = now.phase === 'rest';
    display.textBox(name, 48, 48, 160, 34, { size: 28, color: YELLOW });
    display.textBox(resting ? `Next: set ${set}` : `Set ${set}`, 32, 82, 192, 40, { size: resting ? 26 : 36 });
    display.textBox(`${reps} ${reps === 1 ? 'rep' : 'reps'}`, 40, 122, 176, 32, { size: 26, color: resting ? SOFT : '#ffffff' });
    display.textBox(resting ? clock(now.restEnds - Date.now()) : 'GO', 48, 152, 160, 56, { size: 50, color: resting ? YELLOW : GREEN });
    display.show();
  }

  function changed() {
    flash = 0;
    storage.set('workout', now);
    draw();
  }

  button.onSingle(() => { press(); changed(); });
  button.onDouble(() => { undo(); changed(); });
  button.onLong(() => { next(); changed(); });

  timers.every(250, () => {
    if (now.phase === 'rest') {
      if (Date.now() >= now.restEnds) {
        work(now.at);
        now.restEnded = Date.now();
        changed();
        flash = 8;
        speaker.speak(`Rest is over. ${WORKOUT[now.at].name}, set ${now.done[now.at] + 1}.`);
      }
      draw();
    } else if (flash > 0) {
      flash -= 1;
      draw();
    }
  });
  changed();
}
