// Shows words in different places, then smaller and smaller ones.
const PLACES = [
  { name: 'middle', x: 58, y: 98 },
  { name: 'top', x: 58, y: 24 },
  { name: 'bottom', x: 58, y: 172 },
  { name: 'left', x: 8, y: 98, align: 'left' },
  { name: 'right', x: 108, y: 98, align: 'right' },
];
const SIZES = [32, 24, 20, 16, 12];
const PLACE_SIZE = 28;
const WORDS = ['river', 'candle', 'button', 'garden', 'window', 'ladder', 'pocket', 'silver', 'market', 'bridge'];

export default async function (glasses) {
  const { display, button, storage } = glasses;
  let good = [];
  let smallest = null;
  let step = 0; // first the places, then the sizes, then the result
  let wordOffset = 0;

  function draw() {
    display.clear();
    const word = WORDS[(step + wordOffset) % WORDS.length]; // a new word each time, so you cannot guess
    const place = step < PLACES.length ? PLACES[step] : good[0];
    if (step < PLACES.length + SIZES.length) {
      const size = step < PLACES.length ? PLACE_SIZE : SIZES[step - PLACES.length];
      display.textBox(word, place.x, place.y, 140, 60, { size, align: place.align ?? 'center' });
    } else if (!good.length) {
      display.textBox('No place was readable. Move the glasses, then hold.', 32, 60, 192, 136, { size: 26, color: '#ffd400' });
    } else {
      display.textBox('You see well:', 40, 44, 176, 32, { size: 22, color: '#a0a0a0' });
      display.textBox(good.map((p) => p.name).join(', '), 36, 78, 184, 66, { size: 28, color: '#53e08a' });
      display.textBox(smallest ? `Smallest text: ${smallest}` : `Needs text over ${SIZES[0]}`, 40, 150, 176, 40, { size: 22 });
    }
    display.show();
  }

  function finish() {
    step = PLACES.length + SIZES.length;
    draw();
    return storage.set('result', { good: good.map((p) => p.name), smallest });
  }

  function answer(canRead) {
    if (step >= PLACES.length + SIZES.length) return undefined;
    if (step < PLACES.length) {
      if (canRead) good.push(PLACES[step]);
      step += 1;
      if (step === PLACES.length && !good.length) return finish();
    } else {
      if (!canRead) return finish(); // smaller ones would be harder still
      smallest = SIZES[step - PLACES.length];
      step += 1;
      if (step === PLACES.length + SIZES.length) return finish();
    }
    draw();
    return undefined;
  }

  function start() {
    good = [];
    smallest = null;
    step = 0;
    wordOffset = Math.floor(Math.random() * WORDS.length);
    draw();
  }

  button.onSingle(() => answer(true));
  button.onDouble(() => answer(false));
  button.onLong(start);

  const saved = await storage.get('result');
  if (saved) {
    good = PLACES.filter((p) => saved.good.includes(p.name));
    smallest = saved.smallest;
    step = PLACES.length + SIZES.length;
    draw();
  } else start();
}
