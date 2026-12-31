// Counts only the time the display was lit, and gives the eyes a break.
const LIMITS = [
  { name: '20 min', lit: 20 * 60, rest: 20 },
  { name: '10 min', lit: 10 * 60, rest: 20 },
  { name: '5 min', lit: 5 * 60, rest: 20 },
  { name: '10 s', lit: 10, rest: 5 },
];
const TICK_MS = 250;

export default async function (glasses) {
  const { display, button, timers, storage } = glasses;
  let lit = 0;        // seconds since the last rest
  let total = 0;
  let rests = 0;
  let state = 'on';   // on, off (you chose it) or rest
  let restLeft = 0;
  let last = Date.now();

  const saved = await storage.get('limit');
  let limit = LIMITS.find(({ name }) => name === saved) ?? LIMITS[0];

  const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

  function draw() {
    display.clear();
    if (state === 'on') {
      display.textBox('Lit for', 68, 46, 120, 30, { size: 22, color: '#a0a0a0' });
      display.textBox(clock(lit), 40, 76, 176, 60, { size: 52 });
      display.rect(58, 142, 140, 12, { color: '#a0a0a0' });
      display.rect(58, 142, 140 * Math.min(1, lit / limit.lit), 12, { color: '#ffd400', fill: true });
      display.textBox(`Rest after ${limit.name}`, 48, 160, 160, 28, { size: 20 });
      display.textBox(rests === 1 ? '1 rest' : `${rests} rests`, 78, 190, 100, 24, { size: 18, color: '#a0a0a0' });
    }
    // Off and resting: nothing at all is lit.
    display.show();
  }

  timers.every(TICK_MS, () => {
    const now = Date.now();
    const passed = (now - last) / 1000;
    last = now;
    if (state === 'on') {
      lit += passed;
      total += passed;
      if (lit >= limit.lit) {
        state = 'rest';
        restLeft = limit.rest;
        rests += 1;
      }
      draw();
    } else if (state === 'rest') {
      restLeft -= passed;
      if (restLeft <= 0) { state = 'on'; lit = 0; draw(); }
    }
  });

  button.onSingle(() => {
    if (state === 'rest') lit = 0; // you ended the rest yourself
    state = state === 'on' ? 'off' : 'on';
    glasses.log(`Display ${state}. Lit ${clock(total)} in all.`);
    draw();
  });
  button.onDouble(() => {
    limit = LIMITS[(LIMITS.indexOf(limit) + 1) % LIMITS.length];
    draw();
    return storage.set('limit', limit.name);
  });
  button.onLong(() => { lit = 0; rests = 0; state = 'on'; draw(); });
  draw();
}
