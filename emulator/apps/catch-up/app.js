// Turns a rush of text into one line at a time, slow enough to read.
const MS_PER_WORD = 330; // about 180 words a minute
const SHORTEST_MS = 1200;
const KEEP = 200;

export default function (glasses) {
  const { display, button, speech, timers } = glasses;
  let lines = [];
  let at = -1; // the line on the display
  let stopTimer = null;

  const waiting = () => lines.length - 1 - at;

  function draw() {
    display.clear();
    if (at < 0) {
      display.textBox('Waiting for speech', 40, 80, 176, 96, { size: 28, color: '#a0a0a0' });
    } else {
      display.textBox(lines[at], 28, 60, 200, 112, { size: 32 });
      const behind = waiting() > 0;
      display.textBox(behind ? `${waiting()} waiting` : 'Up to date', 58, 180, 140, 32, { size: 22, color: behind ? '#ffd400' : '#53e08a' });
    }
    display.show();
  }

  /** Shows a line, and after its reading time the next one if there is one. */
  function show(index) {
    at = index;
    stopTimer?.();
    stopTimer = null;
    draw();
    if (at < 0) return;
    const words = lines[at].split(/\s+/).length;
    stopTimer = timers.after(Math.max(SHORTEST_MS, words * MS_PER_WORD), () => {
      stopTimer = null;
      if (waiting() > 0) show(at + 1);
    });
  }

  speech.onText((text) => {
    lines.push(text);
    if (lines.length > KEEP && at > 0) { lines.shift(); at -= 1; }
    // No timer: the current line has been read, so go on at once.
    if (stopTimer) draw();
    else show(at + 1);
  });
  button.onSingle(() => { if (waiting() > 0) show(at + 1); });
  button.onDouble(() => { if (at > 0) show(at - 1); });
  button.onLong(() => { if (waiting() > 0) show(lines.length - 1); });
  draw();
}
