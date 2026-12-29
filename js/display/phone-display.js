// DISPLAY OUTPUT for the phone: a 256x256 canvas standing in for the glasses.
// To use real glasses, write another file whose function returns the same
// three methods: show(lines), flash(), clear().
const SIZE = 256;
const MARGIN = 10;
const FONT = '-apple-system, system-ui, Roboto, "Helvetica Neue", Arial, sans-serif';
const STYLES = {
  title: { size: 40, min: 24, color: '#ffffff' },
  main: { size: 46, min: 24, color: '#ffffff' },
  info: { size: 34, min: 24, color: '#ffffff' },
  timer: { size: 82, min: 40, color: '#ffe100' },
  go: { size: 62, min: 40, color: '#4dff7c' },
};
const FLASHES = 3;
const FLASH_STEP_MS = 200; // 2.5 flashes a second, below the 3-per-second safety limit

export function createPhoneDisplay(canvas) {
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  let lines = [];
  let inverted = false;
  let shown = '';
  let flashTimer = null;

  function draw() {
    ctx.fillStyle = inverted ? '#ffffff' : '#000000';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const fitted = lines.slice(0, 4).map((line) => fit(line.text, STYLES[line.role]));
    const used = fitted.reduce((sum, l) => sum + l.size, 0);
    const gap = (SIZE - 2 * MARGIN - used) / Math.max(1, fitted.length);
    let y = MARGIN + gap / 2;
    for (const line of fitted) {
      ctx.font = font(line.size);
      ctx.fillStyle = inverted ? '#000000' : line.color;
      ctx.fillText(line.text, SIZE / 2, y + line.size / 2);
      y += line.size + gap;
    }
  }

  function fit(text, style) {
    const width = SIZE - 2 * MARGIN;
    let size = style.size;
    const fits = (t) => { ctx.font = font(size); return ctx.measureText(t).width <= width; };
    while (size > style.min && !fits(text)) size -= 2;
    if (!fits(text)) {
      const chars = [...text];
      while (chars.length > 1 && !fits(`${chars.join('').trimEnd()}…`)) chars.pop();
      text = `${chars.join('').trimEnd()}…`;
    }
    return { text, size, color: style.color };
  }

  function stopFlash() {
    clearTimeout(flashTimer);
    flashTimer = null;
    inverted = false;
  }

  return {
    show(next) {
      const key = JSON.stringify(next);
      if (key === shown) return;
      shown = key;
      lines = next;
      draw();
      const label = next.map((l) => l.text).join(', ');
      canvas.setAttribute('aria-label', `Glasses screen: ${label}`);
    },
    flash() {
      stopFlash();
      let step = 0;
      const next = () => {
        inverted = step % 2 === 0 && step < FLASHES * 2;
        draw();
        step += 1;
        flashTimer = step <= FLASHES * 2 ? setTimeout(next, FLASH_STEP_MS) : null;
      };
      next();
    },
    clear() {
      stopFlash();
      shown = '';
      lines = [];
      draw();
    },
  };
}

const font = (size) => `800 ${size}px ${FONT}`;
