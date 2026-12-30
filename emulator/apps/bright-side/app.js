// Puts text where the view behind the display is darkest.
const PLACES = {
  middle: { x: 36, y: 78, width: 184, height: 100 },
  top: { x: 58, y: 28, width: 140, height: 80 },
  bottom: { x: 58, y: 148, width: 140, height: 80 },
  left: { x: 14, y: 78, width: 110, height: 100 },
  right: { x: 132, y: 78, width: 110, height: 100 },
};
// The part of the camera picture that lies behind the display (a square).
const DISPLAY_PART = 0.36;
const BRIGHT = 170; // out of 255
const CLEARLY_DARKER = 25;
const STAY_MS = 1200; // text that jumps around is worse than bright text

export default function (glasses) {
  const { display, button, camera, speech } = glasses;
  let notes = ['Turn left at the bridge', 'Meet at the red door'];
  let current = 0;
  let place = 'middle';
  let locked = false;
  let allBright = false;
  let movedAt = 0;

  function draw() {
    const { x, y, width, height } = PLACES[place];
    display.clear();
    display.textBox(notes[current], x, y, width, height, { size: allBright ? 38 : 26 });
    if (locked) display.textBox('kept here', 78, 224, 100, 20, { size: 16, color: '#ffd400' });
    display.show();
  }

  function brightness({ data, width, height }, area) {
    const side = DISPLAY_PART * width;
    const left = (width - side) / 2 + (area.x / 256) * side;
    const top = (height - side) / 2 + (area.y / 256) * side;
    let sum = 0;
    let count = 0;
    for (let y = top; y < top + (area.height / 256) * side; y += 4) {
      for (let x = left; x < left + (area.width / 256) * side; x += 4) {
        const i = (Math.floor(y) * width + Math.floor(x)) * 4;
        sum += 0.3 * data[i] + 0.6 * data[i + 1] + 0.1 * data[i + 2];
        count += 1;
      }
    }
    return sum / count;
  }

  camera.onFrame((picture) => {
    if (locked || Date.now() - movedAt < STAY_MS) return;
    const pixels = picture.pixels();
    const levels = Object.fromEntries(Object.entries(PLACES).map(([name, area]) => [name, brightness(pixels, area)]));
    const darkest = Object.keys(levels).reduce((a, b) => (levels[b] < levels[a] ? b : a));
    const nowAllBright = levels[darkest] > BRIGHT;
    // With no dark place at all, the middle has the most room for large text.
    const next = nowAllBright ? 'middle' : levels[darkest] < levels[place] - CLEARLY_DARKER ? darkest : place;
    if (next === place && nowAllBright === allBright) return;
    place = next;
    allBright = nowAllBright;
    movedAt = Date.now();
    draw();
  });

  button.onSingle(() => { current = (current + 1) % notes.length; draw(); });
  button.onDouble(() => { locked = !locked; draw(); });
  button.onLong(() => { place = 'middle'; movedAt = Date.now(); draw(); });
  speech.onText((text) => { notes = [text, ...notes].slice(0, 9); current = 0; draw(); });
  draw();
}
