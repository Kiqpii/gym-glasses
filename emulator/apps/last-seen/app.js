// A short memory for things: when and on which side they were last in view.
// "In view now" ends when a few pictures in a row no longer show the thing. One
// miss is not enough: the detector often skips a picture.
const STILL_MS = 1000;
const MISSES = 3;
const NO_PICTURES_MS = 3000; // no new pictures at all: longer than the slowest camera setting
const SURE = 0.45;
const NEVER = new Set(['person']); // people are not things to keep track of

export default function (glasses) {
  const { display, button, camera, ai, speaker, timers } = glasses;
  const memory = new Map(); // label -> { at, side, times, missed }
  let chosen = null;
  let ready = false;

  /** Things seen at least twice: a single hit is often a mistake. */
  const known = () => [...memory].filter(([, thing]) => thing.times > 1);

  function inView({ at, missed }) {
    const age = Date.now() - at;
    return age < STILL_MS || (missed < MISSES && age < NO_PICTURES_MS);
  }

  function ago(thing) {
    if (inView(thing)) return 'in view now';
    const ms = Date.now() - thing.at;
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
      const [label, thing] = list[index];
      display.textBox(label, 32, 48, 192, 52, { size: 40 });
      display.textBox(ago(thing), 40, 100, 176, 40, { size: 28, color: inView(thing) ? '#53e08a' : '#ffd400' });
      display.textBox(thing.side, 48, 140, 160, 32, { size: 24 });
      display.textBox(`${index + 1} of ${list.length}`, 78, 180, 100, 26, { size: 18, color: '#a0a0a0' });
    }
    display.show();
  }

  camera.onFrame(async (picture) => {
    const found = await ai.detectObjects(picture);
    for (const thing of memory.values()) thing.missed += 1;
    for (const { label, score, x, width } of found) {
      if (score < SURE || NEVER.has(label)) continue;
      const centre = x + width / 2;
      const side = centre < 0.38 ? 'on the left' : centre > 0.62 ? 'on the right' : 'in the middle';
      memory.set(label, { at: Date.now(), side, times: (memory.get(label)?.times ?? 0) + 1, missed: 0 });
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
    speaker.speak(label ? `${label}, ${ago(thing).replace(' s ', ' seconds ').replace(' min ', ' minutes ')}, ${thing.side}` : 'Nothing seen yet');
  });
  button.onLong(() => { memory.clear(); chosen = null; draw(); });
  timers.every(1000, draw);
  draw();
}
