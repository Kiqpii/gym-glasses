// Guides the head until one whole object is well inside the picture.
const EDGE = 0.03;      // closer to the border means it is probably cut off
const OFF_CENTRE = 0.16;
const TOO_SMALL = 0.03; // share of the picture
const LOST_AFTER_MS = 2500;

const ARROWS = {
  LEFT: [-1, 0], RIGHT: [1, 0], UP: [0, -1], DOWN: [0, 1],
};

function advise({ x, y, width, height }) {
  const cut = { LEFT: x < EDGE, RIGHT: x + width > 1 - EDGE, UP: y < EDGE, DOWN: y + height > 1 - EDGE };
  if ((cut.LEFT && cut.RIGHT) || (cut.UP && cut.DOWN)) return 'STEP BACK';
  const side = Object.keys(cut).find((name) => cut[name]);
  if (side) return side;
  const dx = x + width / 2 - 0.5;
  const dy = y + height / 2 - 0.5;
  if (Math.abs(dx) > OFF_CENTRE && Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'LEFT' : 'RIGHT';
  if (Math.abs(dy) > OFF_CENTRE) return dy < 0 ? 'UP' : 'DOWN';
  return width * height < TOO_SMALL ? 'GO CLOSER' : 'HOLD STILL';
}

/** Your own arms look like a person who comes in from below. They are not what you want to aim at. */
const isWearer = ({ label, y, height }) => label === 'person' && y + height > 1 - EDGE;

export default function (glasses) {
  const { display, button, camera, ai, speaker } = glasses;
  let chosen = null; // a label, or null for automatic
  let labels = [];
  let target = null; // { label, advice, at }
  let seenOnce = false;

  function arrow(direction, color) {
    const [dx, dy] = ARROWS[direction];
    const cx = 128;
    const cy = 82;
    const tip = [cx + dx * 34, cy + dy * 34];
    display.line(cx - dx * 34, cy - dy * 34, ...tip, { color, lineWidth: 10 });
    for (const turn of [1, -1]) {
      display.line(tip[0] - dx * 22 + dy * 22 * turn, tip[1] - dy * 22 + dx * 22 * turn, ...tip, { color, lineWidth: 10 });
    }
  }

  function draw() {
    display.clear();
    if (!seenOnce) {
      display.textBox('Getting ready...', 40, 88, 176, 80, { size: 28, color: '#a0a0a0' });
    } else if (!target) {
      display.textBox(chosen ? `Looking for: ${chosen}` : 'Nothing known in view', 40, 76, 176, 100, { size: 28, color: '#a0a0a0' });
    } else {
      const { label, advice } = target;
      const good = advice === 'HOLD STILL';
      const color = good ? '#53e08a' : '#ffd400';
      if (ARROWS[advice]) arrow(advice, color);
      else display.circle(128, 82, 32, { color, lineWidth: 8, fill: good });
      display.textBox(advice, 32, 126, 192, 46, { size: 34, color });
      display.textBox(label, 52, 176, 152, 34, { size: 24 });
    }
    display.show();
  }

  camera.onFrame(async (picture) => {
    const found = await ai.detectObjects(picture);
    seenOnce = true;
    labels = [...new Set(found.map((o) => o.label))];
    // Stay with the same thing, so that the advice does not jump around.
    const others = found.filter((o) => !isWearer(o));
    const things = chosen || !others.length ? found : others;
    const object = things.find((o) => o.label === (chosen ?? target?.label)) ?? (chosen ? undefined : things[0]);
    if (object) target = { label: object.label, advice: advise(object), at: Date.now() };
    else if (target && Date.now() - target.at > LOST_AFTER_MS) target = null; // until then keep the last direction
    draw();
  });

  button.onSingle(() => {
    if (!labels.length) return;
    chosen = labels[(labels.indexOf(chosen ?? target?.label) + 1) % labels.length];
    target = null;
    draw();
  });
  button.onDouble(() => {
    speaker.speak(target ? `${target.label}: ${target.advice.toLowerCase()}` : 'Nothing found yet');
  });
  button.onLong(() => { chosen = null; target = null; draw(); });
  draw();
}
