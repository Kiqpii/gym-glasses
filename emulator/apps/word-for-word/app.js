// Asks for the exact words, and shows them in pages with the gaps counted.
const MAX_WORDS = 300;
const QUESTION = 'Copy all text in this picture exactly, word for word, in reading order. Do not sum up, explain, correct or add anything. '
  + 'Write [?] in place of every word you cannot read clearly. Never guess a word. '
  + 'If there is no text, answer only: NO TEXT. If there is more text than fits, end with: [more]';
const PAGE_LETTERS = 60;

function toPages(text) {
  const pages = [];
  let page = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (page && page.length + 1 + word.length > PAGE_LETTERS) {
      pages.push(page);
      page = '';
    }
    page = page ? `${page} ${word}` : word;
  }
  if (page) pages.push(page);
  return pages;
}

export default function (glasses) {
  const { display, button, camera, ai } = glasses;
  let pages = [];
  let at = 0;
  let gaps = 0;
  let busy = false;

  function message(text, color = '#ffffff') {
    display.clear();
    display.textBox(text, 32, 60, 192, 136, { size: 28, color });
    display.show();
  }
  const ready = () => message('Look at a text and press');

  function draw() {
    display.clear();
    display.textBox(pages[at], 30, 48, 196, 118, { size: 26 });
    display.textBox(`Page ${at + 1}/${pages.length}`, 64, 168, 128, 24, { size: 20, color: '#a0a0a0' });
    display.textBox(gaps === 1 ? '1 word unclear' : `${gaps} words unclear`, 60, 194, 136, 24, { size: 18, color: gaps ? '#ffd400' : '#53e08a' });
    display.show();
  }

  async function read() {
    busy = true;
    message('Reading...');
    try {
      const text = await ai.ask(await camera.capture(), QUESTION, { maxWords: MAX_WORDS });
      if (/^\W*no text\W*$/i.test(text)) {
        message('No text found. Go closer and press again.', '#ffd400');
      } else {
        pages = toPages(text);
        gaps = text.split('[?]').length - 1;
        at = 0;
        draw();
      }
    } catch (error) {
      message(error.message, '#ffd400');
    }
    busy = false;
  }

  button.onSingle(() => {
    if (busy) return undefined;
    if (!pages.length) return read();
    if (at < pages.length - 1) { at += 1; draw(); return undefined; }
    display.clear();
    display.textBox('End of the text. Hold for a new one.', 32, 64, 192, 128, { size: 26 });
    display.show();
    return undefined;
  });
  button.onDouble(() => {
    if (busy || !pages.length) return;
    at = Math.max(0, at - 1);
    draw();
  });
  button.onLong(() => {
    if (busy) return;
    pages = [];
    ready();
  });
  ready();
}
