// A short memory for things: when and on which side they were last in view.
// "In view now" ends when a few pictures in a row no longer show the thing. One
// miss is not enough: the detector often skips a picture.
const STILL_MS = 1000;
const MISSES = 3;
const NO_PICTURES_MS = 3000; // no new pictures at all: longer than the slowest camera setting
const SURE = 0.45;
const MAYBE = 0.35; // enough where the thing already was a moment ago
const SAME_PLACE = 0.6; // overlap of two boxes, 0 to 1
const CLOSE = 0.4;      // enough if the thing is not also found next to it
const NEVER = new Set(['person']); // people are not things to keep track of

function overlap(a, b) {
  const wide = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const high = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  if (wide <= 0 || high <= 0) return 0;
  return (wide * high) / (a.width * a.height + b.width * b.height - wide * high);
}

/** The detector can call one mug "cup" and then "bowl". The name with the most votes counts. */
const nameOf = ({ votes }) => Object.keys(votes).reduce((best, name) => (votes[name] > votes[best] ? name : best));

function join(thing, other) {
  for (const [name, votes] of Object.entries(other.votes)) thing.votes[name] = (thing.votes[name] ?? 0) + votes;
  thing.times += other.times;
}

export default function (glasses) {
  const { display, button, camera, ai, speaker, timers } = glasses;
  let memory = []; // { votes: { name: sum of scores }, box, at, side, times, missed }
  let chosen = null;
  let ready = false;

  /** Things seen at least twice: a single hit is often a mistake. */
  const known = () => memory.filter((thing) => thing.times > 1);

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
      const index = Math.max(0, list.indexOf(chosen));
      const thing = list[index];
      display.textBox(nameOf(thing), 32, 48, 192, 52, { size: 40 });
      display.textBox(ago(thing), 40, 100, 176, 40, { size: 28, color: inView(thing) ? '#53e08a' : '#ffd400' });
      display.textBox(thing.side, 48, 140, 160, 32, { size: 24 });
      display.textBox(`${index + 1} of ${list.length}`, 78, 180, 100, 26, { size: 18, color: '#a0a0a0' });
    }
    display.show();
  }

  /** `other` turns out to be the same as `thing`. */
  function forget(other, thing) {
    join(thing, other);
    if (chosen === other) chosen = thing;
    // The one found first keeps its place in the list, so the display does not jump.
    const first = Math.min(memory.indexOf(thing), memory.indexOf(other));
    memory = memory.filter((one) => one !== other && one !== thing);
    memory.splice(first, 0, thing);
  }

  camera.onFrame(async (picture) => {
    const found = await ai.detectObjects(picture);
    const now = Date.now();
    for (const thing of memory) thing.missed += 1;
    for (const { label, score, ...box } of found) {
      if (score < MAYBE || NEVER.has(label)) continue;
      const alsoFound = (thing) => thing.missed === 0 || found.some((other) => other.label === nameOf(thing) && other.label !== label);
      const [here, ...same] = memory.filter((thing) => now - thing.at < NO_PICTURES_MS && overlap(thing.box, box) > (alsoFound(thing) ? SAME_PLACE : CLOSE));
      if (!here && score < SURE) continue;
      for (const other of same) forget(other, here);
      let thing = here ?? memory.find((other) => nameOf(other) === label);
      if (!thing) memory.push(thing = { votes: {}, times: 0 });
      const centre = box.x + box.width / 2;
      const side = centre < 0.38 ? 'on the left' : centre > 0.62 ? 'on the right' : 'in the middle';
      thing.votes[label] = (thing.votes[label] ?? 0) + score;
      if (score >= SURE) thing.times += 1; // a weak hit keeps a thing in view, but proves nothing
      Object.assign(thing, { box, side, at: now, missed: 0 });
      // One line for each name: where it was seen last.
      const twin = memory.find((other) => other !== thing && nameOf(other) === nameOf(thing));
      if (twin) forget(twin, thing);
    }
    ready = true;
    draw();
  });

  button.onSingle(() => {
    const list = known();
    if (list.length) chosen = list[(Math.max(0, list.indexOf(chosen)) + 1) % list.length];
    draw();
  });
  button.onDouble(() => {
    const list = known();
    const thing = list.includes(chosen) ? chosen : list[0];
    speaker.speak(thing ? `${nameOf(thing)}, ${ago(thing).replace(' s ', ' seconds ').replace(' min ', ' minutes ')}, ${thing.side}` : 'Nothing seen yet');
  });
  button.onLong(() => { memory = []; chosen = null; draw(); });
  timers.every(1000, draw);
  draw();
}
