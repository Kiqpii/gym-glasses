// Holds on to numbers, each with the words around it that give it meaning.
const NUMBER = /^[+$€£]?[a-z]?\d+(?:[.:,/-]\d+)*(?:[a-z]{1,2}|%|°)?[$€£]?$/i; // 9:15, 12.50, B12, 3rd, 20%
const DIGITS = /^\+?\d{1,4}$/; // a piece of a long number, such as 482 913
const SMALL = 'zero|oh|one|two|three|four|five|six|seven|eight|nine';
const LARGE = 'ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million';
const SPELLED = new RegExp(`^(?:${SMALL}|${LARGE}|double|triple)(?:-(?:${SMALL}))?$`, 'i');
const LARGE_WORD = new RegExp(`^(?:${LARGE})(?:-|$)`, 'i');
const ORDINAL = /^(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)$/i;
const ORDINAL_AFTER = /^(?:floor|street|avenue|exit|door|left|right|aisle|row|stop|platform)$/i;
// "Platform four" matters; "one of them" does not.
const PLACE = /^(?:platform|gate|room|floor|line|bus|train|track|table|seat|number|exit|terminal|aisle|page|code|flight|row|desk|step)$/i;
const LABEL = /^(?:at|until|before|after|by|in|costs?|for)$/i;
const AFTER = /^(?:minutes?|mins?|hours?|days?|weeks?|months?|years?|euros?|dollars?|pounds?|cents?|percent|people|am|pm|a\.m|p\.m|o'?clock|meters?|metres?|miles?|kilometers?|kilometres?|km|kg|grams?|milliliters?|millilitres?|ml|liters?|litres?|cups?|degrees|left|right|street|avenue|floor|times|pieces|star|tablets?|pills?)$/i;
const NO_MEANING = /^(?:is|are|was|were|be|the|a|an|uh|um|er|and|of|to|that|this|it|it's|not|like|about|said|on|with)$/i;
const KEEP = 12;
const ROWS = 3;

function findNumbers(text) {
  const words = text.replace(/\u2019/g, "'").split(/\s+/).filter(Boolean)
    .map((w) => ({ word: w.replace(/^["'(]+|[.,!?;:"')]+$/g, ''), stop: /[.,!?;:]["')]*$/.test(w) }));
  const at = (i) => words[i]?.word ?? '';
  const isDigits = (i) => DIGITS.test(at(i));
  const isSpelled = (i) => SPELLED.test(at(i));
  /** Where the row of words that belong to the same number ends. */
  const rowEnd = (start, belongs) => {
    let end = start;
    while (!words[end].stop && belongs(end + 1)) end += 1;
    return end;
  };

  const found = [];
  for (let i = 0; i < words.length; i += 1) {
    const from = i;
    let end = -1;
    let sure = true;
    if (/^(?:half|quarter)$/i.test(at(i)) && /^(?:past|to)$/i.test(at(i + 1)) && (isSpelled(i + 2) || isDigits(i + 2))) {
      end = i + 2;
    } else if (isDigits(i) || isSpelled(i)) {
      const belongs = isDigits(i) ? isDigits : isSpelled;
      end = rowEnd(i, belongs);
      // "two hundred and four"
      if (!words[end].stop && /^(?:hundred|thousand)$/i.test(at(end)) && /^and$/i.test(at(end + 1)) && isSpelled(end + 2)) end = rowEnd(end + 2, belongs);
      // A pause inside a phone number: "five five five, zero one nine nine"
      while (end - i >= 2 && words[end].stop && belongs(end + 1) && rowEnd(end + 1, belongs) - end >= 3) end = rowEnd(end + 1, belongs);
      sure = isDigits(i) || end > i || LARGE_WORD.test(at(i)) || PLACE.test(at(i - 1))
        || (!/^one$/i.test(at(i)) && !words[i].stop && AFTER.test(at(i + 1))) || (!/^one$/i.test(at(i)) && LABEL.test(at(i - 1)));
    } else if (NUMBER.test(at(i))) {
      end = i;
    } else if (ORDINAL.test(at(i)) && ORDINAL_AFTER.test(at(i + 1))) {
      end = i;
    }
    if (end < 0 || !sure) continue;
    const before = i && !words[i - 1].stop && !NO_MEANING.test(at(i - 1)) ? at(i - 1) : '';
    const usesAfter = !words[end].stop && (AFTER.test(at(end + 1)) || ORDINAL.test(at(i)));
    found.push([before, ...words.slice(from, end + 1).map((w) => w.word), usesAfter ? at(end + 1) : ''].filter(Boolean).join(' '));
    i = usesAfter ? end + 1 : end;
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
