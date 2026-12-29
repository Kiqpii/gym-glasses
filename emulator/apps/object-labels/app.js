const GREEN = '#4dff7c';

export default function (glasses) {
  const { display, camera, button, ai } = glasses;
  let boxes = false;
  let objects = null; // null until the first answer

  function draw() {
    display.clear();
    if (objects === null) {
      display.textBox('Getting ready…', 30, 78, 196, 100, { size: 30 });
    } else if (objects.length === 0) {
      display.textBox('Nothing I know', 30, 78, 196, 100, { size: 26, color: '#a0a0a0' });
    } else if (boxes) {
      drawBoxes();
    } else {
      drawList();
    }
    display.show();
  }

  /** The most certain objects, the same kind counted together. */
  function drawList() {
    const counts = new Map();
    for (const { label } of objects) counts.set(label, (counts.get(label) ?? 0) + 1);
    const lines = [...counts].slice(0, 4).map(([label, n]) => (n > 1 ? `${n}× ${label}` : label));
    const top = 128 - lines.length * 20;
    lines.forEach((line, i) => display.textBox(line, 34, top + i * 40, 188, 38, { size: 30, color: GREEN }));
  }

  /** A small map of the camera picture. */
  function drawBoxes() {
    objects.slice(0, 4).forEach(({ label, x, y, width, height }, i) => {
      display.rect(40 + x * 176, 40 + y * 176, width * 176, height * 176, { color: GREEN });
      // Every other name goes at the bottom of its box, so they overlap less.
      const textY = i % 2 ? 36 + Math.min(1, y + height) * 176 - 16 : 42 + Math.max(0, y) * 176;
      display.text(label, 44 + Math.max(0, x) * 176, textY, { size: 18 });
    });
  }

  button.onSingle(() => { boxes = !boxes; draw(); });
  camera.onFrame(async (picture) => {
    objects = await ai.detectObjects(picture);
    draw();
  });
  draw();
}
