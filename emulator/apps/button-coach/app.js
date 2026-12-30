// Asks for presses in random order and finds the pair you mix up most.
const KINDS = ['PRESS', 'DOUBLE', 'HOLD'];
const EACH = 3;
const FEEDBACK_MS = 700;

export default function (glasses) {
  const { display, button, timers, storage } = glasses;
  let tasks = [];
  let at = 0;
  let mistakes = []; // { wanted, got }
  let answered = false; // showing right or wrong
  let best = null;

  function start() {
    tasks = KINDS.flatMap((kind) => Array(EACH).fill(kind));
    for (let i = tasks.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
    }
    at = 0;
    mistakes = [];
    ask();
  }

  function ask() {
    answered = false;
    display.clear();
    display.textBox('Do:', 78, 56, 100, 34, { size: 24, color: '#a0a0a0' });
    display.textBox(tasks[at], 32, 92, 192, 64, { size: 48, color: '#ffd400' });
    display.textBox(`${at + 1} of ${tasks.length}`, 68, 170, 120, 32, { size: 22, color: '#a0a0a0' });
    display.show();
  }

  function feedback(got) {
    const right = got === tasks[at];
    display.clear();
    display.textBox(right ? 'Right' : `That was ${got}`, 32, 82, 192, 92, { size: 40, color: right ? '#53e08a' : '#ff5a4d' });
    display.show();
  }

  function worstPair() {
    const counts = {};
    for (const { wanted, got } of mistakes) {
      const pair = `${wanted} came out as ${got}`;
      counts[pair] = (counts[pair] ?? 0) + 1;
    }
    const [[pair, count]] = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return `${pair}, ${count}x`;
  }

  async function finish() {
    const score = tasks.length - mistakes.length;
    const improved = best === null || score > best;
    if (improved) best = score;
    display.clear();
    display.textBox(`${score} of ${tasks.length}`, 40, 46, 176, 52, { size: 42, color: mistakes.length ? '#ffd400' : '#53e08a' });
    display.textBox(mistakes.length ? worstPair() : 'No mistakes', 36, 102, 184, 66, { size: 24 });
    display.textBox(`Best: ${best}`, 68, 174, 120, 30, { size: 20, color: '#a0a0a0' });
    display.show();
    if (improved) await storage.set('best', best);
  }

  function pressed(got) {
    if (answered) return;
    if (at >= tasks.length) { start(); return; }
    answered = true;
    if (got !== tasks[at]) mistakes.push({ wanted: tasks[at], got });
    feedback(got);
    timers.after(FEEDBACK_MS, () => {
      at += 1;
      if (at < tasks.length) { ask(); return; }
      answered = false;
      return finish();
    });
  }

  button.onSingle(() => pressed('PRESS'));
  button.onDouble(() => pressed('DOUBLE'));
  button.onLong(() => pressed('HOLD'));
  start();
  return storage.get('best').then((saved) => { best = saved; });
}
