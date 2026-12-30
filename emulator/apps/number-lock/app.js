// Holds on to numbers, each with the words around it that give it meaning.
const NUMBER = /^[$€£]?[a-z]?\d+(?:[.:,/-]\d+)*(?:[a-z]{1,2}|%|°)?[$€£]?$/i; // 9:15, 12.50, B12, 3rd, 20%
const SPELLED = /^(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|thirty|forty|fifty|hundred)$/i;
// "Platform four" matters; "one of them" does not.
const LABEL = /^(?:platform|gate|room|floor|line|bus|train|track|table|seat|number|exit|terminal|aisle|page|at|until|before|after|by|in|costs?|for)$/i;
const AFTER = /^(?:minutes?|hours?|days?|weeks?|euros?|dollars?|pounds?|cents?|percent|people|am|pm|a\.m|p\.m|o'?clock|meters?|metres?|miles?|kilometers?|kilometres?|km|kg|grams?|degrees|left|right|street|avenue|floor|times|pieces|hundred)$/i;
const KEEP = 12;
const ROWS = 3;

function findNumbers(text) {
  const words = text.replace(/\u2019/g, "'").split(/\s+/).map((w) => w.replace(/^["'(]+|[.,!?;:"')]+$/g, ''));
  const found = [];
  for (let i = 0; i < words.length; i += 1) {
    const before = words[i - 1] ?? '';
    const after = words[i + 1] ?? '';
    const isNumber = NUMBER.test(words[i]) && /\d/.test(words[i]);
    const isSpelled = SPELLED.test(words[i]) && (LABEL.test(before) || AFTER.test(after));
    if (isNumber || isSpelled) {
      const usesAfter = AFTER.test(after);
      found.push([before, words[i], usesAfter ? after : ''].filter(Boolean).join(' '));
      if (usesAfter) i += 1;
    }
  }
  return found;
}

export default function (glasses) {
  const { display, button, speech } = glasses;
  let items = []; // newest first
  let chosen = 0;
  let latest = '';

  function draw() {
    display.clear();
    if (!items.length) {
      display.textBox('Numbers will stay here', 40, 78, 176, 92, { size: 28, color: '#a0a0a0' });
    } else {
      const top = Math.min(Math.max(0, chosen - 1), Math.max(0, items.length - ROWS));
      items.slice(top, top + ROWS).forEach((item, row) => {
        const isChosen = top + row === chosen;
        display.textBox(item, 30, 46 + row * 44, 196, 40, { size: isChosen ? 32 : 24, color: isChosen ? '#ffd400' : '#ffffff' });
      });
      if (items.length > ROWS) display.textBox(`${chosen + 1} of ${items.length}`, 78, 180, 100, 22, { size: 18, color: '#a0a0a0' });
    }
    if (latest) display.textBox(latest, 60, 204, 136, 24, { size: 14, color: '#a0a0a0' });
    display.show();
  }

  speech.onText((text) => {
    latest = text;
    const found = findNumbers(text);
    if (found.length) {
      const old = items.filter((item) => !found.some((f) => f.toLowerCase() === item.toLowerCase()));
      items = [...found, ...old].slice(0, KEEP);
      chosen = 0;
    }
    draw();
  });
  button.onSingle(() => { if (items.length) chosen = (chosen + 1) % items.length; draw(); });
  button.onDouble(() => {
    items.splice(chosen, 1);
    chosen = Math.max(0, Math.min(chosen, items.length - 1));
    draw();
  });
  button.onLong(() => { items = []; chosen = 0; latest = ''; draw(); });
  draw();
}
