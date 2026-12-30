// Compares each picture with the last one it kept, on a coarse grid.
const COLUMNS = 16;
const ROWS = 12;
const CELL_CHANGED = 12; // of 255; less than this is camera noise
const LEVELS = [
  { name: 'Normal', share: 0.12 }, // a picture is new if this share of cells changed
  { name: 'Keeps more', share: 0.04 },
  { name: 'Keeps less', share: 0.3 },
];
const ENOUGH = 10;

function shrink(picture) {
  const { data, width, height } = picture.pixels();
  const sums = new Float64Array(COLUMNS * ROWS);
  const counts = new Uint32Array(COLUMNS * ROWS);
  for (let y = 0; y < height; y += 4) {
    const row = Math.floor((y / height) * ROWS);
    for (let x = 0; x < width; x += 4) {
      const cell = row * COLUMNS + Math.floor((x / width) * COLUMNS);
      const i = (y * width + x) * 4;
      sums[cell] += (data[i] + data[i + 1] + data[i + 2]) / 3;
      counts[cell] += 1;
    }
  }
  return sums.map((sum, i) => sum / counts[i]);
}

export default function (glasses) {
  const { display, button, camera, speaker } = glasses;
  let level = 0;
  let kept = 0;
  let seen = 0;
  let lastKept = null;
  let lastWasKept = false;

  const percent = () => Math.round((1 - kept / seen) * 100);

  function draw() {
    display.clear();
    if (seen < ENOUGH) {
      display.textBox('Watching...', 40, 80, 176, 60, { size: 30, color: '#a0a0a0' });
    } else {
      display.textBox('Skipped', 58, 46, 140, 32, { size: 24, color: '#a0a0a0' });
      display.textBox(`${percent()}%`, 40, 78, 176, 70, { size: 60, color: '#53e08a' });
      display.textBox(`${seen - kept} of ${seen} pictures`, 36, 150, 184, 28, { size: 20 });
    }
    display.textBox(LEVELS[level].name, 68, 184, 120, 26, { size: 18, color: '#a0a0a0' });
    // The dot lights up whenever a picture was worth keeping.
    display.circle(128, 32, 7, { color: lastWasKept ? '#ffd400' : '#505050', fill: true });
    display.show();
  }

  function reset() {
    kept = 0;
    seen = 0;
    lastKept = null;
    draw();
  }

  camera.onFrame((picture) => {
    const small = shrink(picture);
    seen += 1;
    const changed = lastKept ? small.filter((value, i) => Math.abs(value - lastKept[i]) > CELL_CHANGED).length / small.length : 1;
    lastWasKept = changed >= LEVELS[level].share;
    if (lastWasKept) {
      kept += 1;
      lastKept = small;
    }
    draw();
  });
  button.onSingle(() => { level = (level + 1) % LEVELS.length; reset(); });
  button.onDouble(reset);
  button.onLong(() => { if (seen >= ENOUGH) speaker.speak(`${percent()} percent of the pictures were not needed.`); });
  draw();
}
