// A short memory for things: when and on which side they were last in view.
const IN_VIEW_MS = 3000; // longer than the slowest camera setting
const SURE = 0.45;
const NEVER = new Set(['person']); // people are not things to keep track of

export default function (glasses) {
  const { display, button, camera, ai, speaker, timers } = glasses;
  const memory = new Map(); // label -> { at, side, times }
  let chosen = null;
  let ready = false;

  /** Things seen at least twice: a single hit is often a mistake. */
  const known = () => [...memory].filter(([, thing]) => thing.times > 1);

  function ago(ms) {
    if (ms < IN_VIEW_MS) return 'in view now';
    const seconds = Math.round(ms / 1000);
    return seconds < 90 ? `${seconds} s ago` : `${Math.round(seconds / 60)} min ago`;
  }

  function draw() {
    const list = known();
    display.clear();
    if (!list.length) {
      display.textBox(ready ? 'Look around' : 'Getting ready...', 40, 84, 176, 84, { size: 30, color: '#a0a0a0' });
    } else {
      const index = Math.max(0, list.findIndex(([label]) => label === chosen));
      const [label, { at, side }] = list[index];
      const age = Date.now() - at;
      display.textBox(label, 32, 48, 192, 52, { size: 40 });
      display.textBox(ago(age), 40, 100, 176, 40, { size: 28, color: age < IN_VIEW_MS ? '#53e08a' : '#ffd400' });
      display.textBox(side, 48, 140, 160, 32, { size: 24 });
      display.textBox(`${index + 1} of ${list.length}`, 78, 180, 100, 26, { size: 18, color: '#a0a0a0' });
    }
    display.show();
  }

  camera.onFrame(async (picture) => {
    for (const { label, score, x, width } of await ai.detectObjects(picture)) {
      if (score < SURE || NEVER.has(label)) continue;
      const centre = x + width / 2;
      const side = centre < 0.38 ? 'on the left' : centre > 0.62 ? 'on the right' : 'in the middle';
      memory.set(label, { at: Date.now(), side, times: (memory.get(label)?.times ?? 0) + 1 });
    }
    ready = true;
    draw();
  });

  button.onSingle(() => {
    const labels = known().map(([label]) => label);
    if (labels.length) chosen = labels[(Math.max(0, labels.indexOf(chosen)) + 1) % labels.length];
    draw();
  });
  button.onDouble(() => {
    const list = known();
    const [label, thing] = list.find(([name]) => name === chosen) ?? list[0] ?? [];
    speaker.speak(label ? `${label}, ${ago(Date.now() - thing.at).replace(' s ', ' seconds ').replace(' min ', ' minutes ')}, ${thing.side}` : 'Nothing seen yet');
  });
  button.onLong(() => { memory.clear(); chosen = null; draw(); });
  timers.every(1000, draw);
  draw();
}
