// Shows each spoken turn apart. The newest one that was not yours is large.
const KEEP = 20;

export default function (glasses) {
  const { display, button, speech } = glasses;
  let turns = []; // { text, mine }, newest last

  function draw() {
    const others = turns.filter((turn) => !turn.mine);
    const newest = others.at(-1);
    const before = others.at(-2);
    const last = turns.at(-1);

    display.clear();
    if (!last) display.textBox('Waiting for someone to talk', 40, 80, 176, 96, { size: 28, color: '#a0a0a0' });
    if (before) {
      display.textBox(before.text, 48, 40, 160, 44, { size: 20, color: '#a0a0a0' });
      display.line(78, 90, 178, 90, { color: '#606060' });
    }
    if (newest) display.textBox(newest.text, 32, 96, 192, 90, { size: 30 });
    if (last?.mine) display.textBox(`Me: ${last.text}`, 56, 192, 144, 26, { size: 16, color: '#4da3ff' });
    display.show();
  }

  speech.onText((text) => {
    turns = [...turns, { text, mine: false }].slice(-KEEP);
    draw();
  });
  button.onSingle(() => {
    if (turns.length) turns.at(-1).mine = true;
    draw();
  });
  button.onDouble(() => {
    const marked = turns.findLast((turn) => turn.mine);
    if (marked) marked.mine = false;
    draw();
  });
  button.onLong(() => { turns = []; draw(); });
  draw();
}
