// "First do this, then that, and finally ..." becomes a list of single steps.
const CONNECTORS = 'and then|and after that|and finally|after that|afterwards|then|next|finally|lastly';
const SPLIT = new RegExp(`[.!?;]+\\s+|,?\\s+(?:${CONNECTORS})\\b,?\\s*`, 'i');
const START = new RegExp(`^(?:(?:okay|ok|so|well|and|first(?: of all)?|second|third|${CONNECTORS}|you (?:have to|need to|must|should))\\b[,\\s]*)+`, 'i');

function toSteps(text) {
  return text.split(SPLIT)
    .map((part) => part.replace(START, '').replace(/[\s,.;!]+$/, '').trim())
    .filter((part) => /[\p{L}\p{N}]/u.test(part))
    .map((part) => part[0].toUpperCase() + part.slice(1));
}

export default async function (glasses) {
  const { display, button, speech, storage } = glasses;
  let { steps, at } = await storage.get('steps', { steps: [], at: 0 });

  const save = () => storage.set('steps', { steps, at });

  function draw() {
    display.clear();
    if (!steps.length) {
      display.textBox('Tell me what to do', 40, 78, 176, 92, { size: 30, color: '#a0a0a0' });
    } else if (at >= steps.length) {
      display.textBox('All done', 40, 76, 176, 64, { size: 40, color: '#53e08a' });
      display.textBox('Hold to forget', 58, 150, 140, 40, { size: 20, color: '#a0a0a0' });
    } else {
      display.textBox(`Step ${at + 1} of ${steps.length}`, 58, 40, 140, 32, { size: 22, color: '#ffd400' });
      display.textBox(steps[at], 30, 76, 196, 104, { size: 32 });
      if (steps.length <= 9) {
        const left = 128 - (steps.length - 1) * 9;
        steps.forEach((_, i) => display.circle(left + i * 18, 200, 5, { color: i < at ? '#53e08a' : i === at ? '#ffd400' : '#707070', fill: true }));
      }
    }
    display.show();
  }

  speech.onText((text) => {
    if (at >= steps.length) { steps = []; at = 0; } // the old ones are done
    steps = [...steps, ...toSteps(text)];
    draw();
    return save();
  });
  button.onSingle(() => { if (at < steps.length) at += 1; draw(); return save(); });
  button.onDouble(() => { at = Math.max(0, at - 1); draw(); return save(); });
  button.onLong(() => { steps = []; at = 0; draw(); return save(); });
  draw();
}
