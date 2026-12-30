// Writes numbers out the way a person would say them.
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
const PARTS = { 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 8: 'eighth', 10: 'tenth', 16: 'sixteenth' };
const SYMBOLS = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' };
const UNITS = { // short: [one, many]
  cup: ['cup', 'cups'], cups: ['cup', 'cups'], tsp: ['teaspoon', 'teaspoons'], tbsp: ['tablespoon', 'tablespoons'],
  teaspoon: ['teaspoon', 'teaspoons'], tablespoon: ['tablespoon', 'tablespoons'],
  oz: ['ounce', 'ounces'], lb: ['pound', 'pounds'], lbs: ['pound', 'pounds'], g: ['gram', 'grams'], kg: ['kilogram', 'kilograms'],
  ml: ['milliliter', 'milliliters'], l: ['liter', 'liters'], min: ['minute', 'minutes'], hr: ['hour', 'hours'], h: ['hour', 'hours'],
  hour: ['hour', 'hours'], inch: ['inch', 'inches'], in: ['inch', 'inches'], cm: ['centimeter', 'centimeters'], mm: ['millimeter', 'millimeters'],
};
const UNIT = Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|');
const article = (word) => (/^([aeio]|hour)/.test(word) ? 'an' : 'a');
const inWords = (n) => NUMBERS[n] ?? String(n);

function fraction(whole, top, bottom, unit) {
  const [one, many] = UNITS[unit?.toLowerCase()] ?? [];
  const part = bottom === 2 ? 'half' : `${inWords(top)} ${PARTS[bottom]}${top > 1 ? 's' : ''}`;
  if (whole) return `${inWords(whole)} and ${bottom === 2 ? 'a half' : part}${one ? ` ${many}` : ''}`;
  if (!one) return bottom === 2 ? 'one half' : part;
  return bottom === 2 ? `half ${article(one)} ${one}` : `${part} of ${article(one)} ${one}`;
}

export function toSpeech(text) {
  return text
    .replace(/(\d)?\s*([½⅓⅔¼¾⅛⅜⅝⅞])/g, (_, whole, symbol) => `${whole ? `${whole} ` : ''}${SYMBOLS[symbol]}`)
    .replace(new RegExp(`(?<![\\d/.])(?:(\\d+)[ -])?(\\d+)\\s*[/\u2044]\\s*(\\d+)(?![\\d/])(?:[ -]?(${UNIT})\\b\\.?)?`, 'gi'), (all, whole, top, bottom, unit) => {
      const isPart = PARTS[bottom] && Number(top) > 0 && Number(top) < Number(bottom);
      return isPart ? fraction(Number(whole ?? 0), Number(top), Number(bottom), unit) : all.replace(/\s*[/\u2044]\s*/, ' slash ');
    })
    .replace(/(\d)\s*°\s*([CF])\b/g, (_, digit, scale) => `${digit} degrees ${scale === 'C' ? 'Celsius' : 'Fahrenheit'}`)
    .replace(/(\d)\s*°/g, '$1 degrees')
    .replace(/(\d)\s*[-\u2013]\s*(?=\d)/g, '$1 to ')
    .replace(/(\d)\s*x\s*(?=\d)/gi, '$1 by ')
    .replace(new RegExp(`(?<![\\d.,])(\\d+(?:[.,]\\d+)?)\\s*(${UNIT})\\b(?!')\\.?`, 'gi'), (_, n, unit) => {
      const [one, many] = UNITS[unit.toLowerCase()];
      return `${n} ${n === '1' ? one : many}`;
    });
}

export default function (glasses) {
  const { display, button, speech, speaker, timers } = glasses;
  let written = '';
  let spoken = '';
  let turn = 0; // a newer request ends an older, slow one

  function draw() {
    display.clear();
    if (!written) {
      display.textBox('Waiting for a line to read out', 36, 74, 184, 104, { size: 28, color: '#a0a0a0' });
    } else {
      display.textBox(written, 44, 42, 168, 56, { size: 24, color: '#a0a0a0' });
      display.line(88, 104, 168, 104, { color: '#606060' });
      display.textBox(spoken, 28, 110, 200, 96, { size: 30 });
    }
    display.show();
  }

  function say() {
    turn += 1;
    speaker.stop();
    return speaker.speak(spoken);
  }

  async function saySlowly() {
    turn += 1;
    const mine = turn;
    speaker.stop();
    const words = spoken.split(/\s+/);
    for (let i = 0; i < words.length && mine === turn; i += 3) {
      await speaker.speak(words.slice(i, i + 3).join(' '));
      await timers.wait(600);
    }
  }

  speech.onText((text) => {
    written = text;
    spoken = toSpeech(text);
    draw();
    return say();
  });
  button.onSingle(() => { if (written) return say(); return undefined; });
  button.onDouble(() => { if (written) return saySlowly(); return undefined; });
  button.onLong(() => { turn += 1; speaker.stop(); written = ''; draw(); });
  draw();
}
