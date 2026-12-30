// Draws what the app asked for on the 256x256 display. Black is transparent.
export const DISPLAY_SIZE = 256;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const MIN_SIZE = 12;
const LINE = 1.2;

export function createDisplay(canvas) {
  canvas.width = DISPLAY_SIZE;
  canvas.height = DISPLAY_SIZE;
  const ctx = canvas.getContext('2d');
  let shapes = [];
  let round = true;

  const setFont = (size) => { ctx.font = `600 ${size}px ${FONT}`; };

  function draw() {
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, DISPLAY_SIZE, DISPLAY_SIZE);
    if (round) {
      ctx.beginPath();
      ctx.arc(DISPLAY_SIZE / 2, DISPLAY_SIZE / 2, DISPLAY_SIZE / 2, 0, Math.PI * 2);
      ctx.clip();
    }
    for (const shape of shapes) {
      // An unknown colour would silently keep the previous one: start at white.
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#fff';
      ctx.fillStyle = shape.color;
      ctx.strokeStyle = shape.color;
      ctx.lineWidth = shape.lineWidth;
      drawShape[shape.kind](shape);
    }
    ctx.restore();
  }

  const paint = (fill) => (fill ? ctx.fill() : ctx.stroke());
  const drawShape = {
    text(s) {
      setFont(s.size);
      ctx.textAlign = s.align;
      ctx.textBaseline = 'top';
      ctx.fillText(s.text, s.x, s.y);
    },
    textBox(s) {
      let { size } = s;
      let lines = wrap(s.text, s.width, size);
      while (size > MIN_SIZE && lines.length * size * LINE > s.height) {
        size -= 1;
        lines = wrap(s.text, s.width, size);
      }
      const room = Math.max(1, Math.floor(s.height / (size * LINE)));
      if (lines.length > room) {
        lines = lines.slice(0, room);
        lines[room - 1] = `${lines[room - 1].replace(/.{0,2}$/u, '')}…`;
      }
      ctx.textAlign = s.align;
      ctx.textBaseline = 'middle';
      const x = { left: s.x, center: s.x + s.width / 2, right: s.x + s.width }[s.align] ?? s.x;
      const top = s.y + (s.height - lines.length * size * LINE) / 2;
      lines.forEach((line, i) => ctx.fillText(line, x, top + (i + 0.5) * size * LINE));
    },
    rect(s) {
      ctx.beginPath();
      ctx.rect(s.x, s.y, s.width, s.height);
      paint(s.fill);
    },
    circle(s) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      paint(s.fill);
    },
    line(s) {
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    },
  };

  function wrap(text, width, size) {
    setFont(size);
    const fits = (t) => ctx.measureText(t).width <= width;
    const lines = [];
    for (const paragraph of text.split('\n')) {
      let line = '';
      for (let word of paragraph.split(/\s+/)) {
        if (fits(line ? `${line} ${word}` : word)) {
          line = line ? `${line} ${word}` : word;
          continue;
        }
        if (line) lines.push(line);
        // A single word wider than the box is cut into pieces.
        while (!fits(word) && [...word].length > 1) {
          const letters = [...word];
          let n = letters.length - 1;
          while (n > 1 && !fits(letters.slice(0, n).join(''))) n -= 1;
          lines.push(letters.slice(0, n).join(''));
          word = letters.slice(n).join('');
        }
        line = word;
      }
      lines.push(line);
    }
    return lines;
  }

  draw();
  return {
    canvas,
    show(next) { shapes = next; draw(); },
    clear() { shapes = []; draw(); },
    setRound(value) { round = value; draw(); },
    get round() { return round; },
    /** All text on the display, for screen readers and tests. */
    get text() { return shapes.filter((s) => s.text).map((s) => s.text).join(' | '); },
  };
}
