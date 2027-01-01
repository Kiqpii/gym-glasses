// The transcript on the page: time, text, uncertain words, corrections, export.
const $ = (id) => document.getElementById(id);
const two = (n) => String(n).padStart(2, '0');
export const clock = (s) => `${Math.floor(s / 60)}:${two(Math.floor(s % 60))}`;

/** on: { jump(seconds), corrected() } */
export function createPanel(on) {
  let sentences = [];
  let current = -1;
  const list = $('transcript');

  function line(sentence) {
    const row = document.createElement('li');
    row.dir = 'auto';
    const time = document.createElement('button');
    time.className = 'time';
    time.textContent = clock(sentence.start);
    time.title = 'Go to this moment';
    time.addEventListener('click', () => on.jump(sentence.start));
    const text = document.createElement('span');
    text.className = 'said';
    text.append(...words(sentence));
    const edit = document.createElement('button');
    edit.className = 'edit';
    edit.textContent = 'Correct';
    edit.setAttribute('aria-label', `Correct the line at ${clock(sentence.start)}`);
    edit.addEventListener('click', () => change(row, sentence, text, edit));
    row.append(time, text, edit);
    if (sentence.delay !== undefined) {
      const delay = document.createElement('span');
      delay.className = 'delay';
      delay.textContent = `${sentence.delay.toFixed(1)} s late`;
      row.insertBefore(delay, edit);
    }
    return row;
  }

  function words(sentence) {
    if (!sentence.words) return [sentence.text]; // corrected by hand
    return sentence.words.flatMap((word, i) => {
      const space = i ? [' '] : [];
      if (!word.unsure) return [...space, word.text];
      const mark = document.createElement('mark');
      mark.textContent = word.text;
      mark.title = `The model is not sure (${Math.round(word.sure * 100)}%)`;
      return [...space, mark];
    });
  }

  function change(row, sentence, text, edit) {
    const input = document.createElement('input');
    input.value = sentence.text;
    input.dir = 'auto';
    input.setAttribute('aria-label', 'Corrected text');
    let finished = false;
    const finish = (save) => {
      if (finished) return;
      finished = true;
      const value = input.value.trim();
      if (save && value && value !== sentence.text) {
        sentence.text = value;
        delete sentence.words;
        sentence.corrected = true;
        on.corrected();
      }
      text.replaceChildren(...words(sentence));
      row.replaceChild(text, input);
      edit.hidden = false;
      edit.focus();
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finish(true); }
      if (e.key === 'Escape') finish(false);
    });
    input.addEventListener('blur', () => finish(true));
    row.replaceChild(input, text);
    edit.hidden = true;
    input.focus();
  }

  const showUnsure = () => { $('unsure').hidden = !list.querySelector('mark'); };

  return {
    show(next) {
      sentences = next;
      current = -1;
      list.replaceChildren(...sentences.map(line));
      $('transcript-tools').hidden = !sentences.length;
      showUnsure();
      list.hidden = !sentences.length;
    },
    add(sentence) {
      const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
      if (!sentences.includes(sentence)) sentences.push(sentence);
      list.append(line(sentence));
      list.hidden = false;
      $('transcript-tools').hidden = false;
      showUnsure();
      if (atEnd) list.scrollTop = list.scrollHeight;
    },
    /** Marks the line that is being said now. */
    follow(seconds) {
      const now = sentences.findIndex((s) => seconds >= s.start && seconds < s.end + 0.3);
      if (now === current || now < 0) return;
      list.children[current]?.classList.remove('is-now');
      current = now;
      const row = list.children[now];
      row.classList.add('is-now');
      if (!list.contains(document.activeElement)) list.scrollTop = row.offsetTop - list.clientHeight / 2;
    },
  };
}

const stamp = (s, comma) => {
  const ms = Math.round(s * 1000);
  return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)}${comma}${String(ms % 1000).padStart(3, '0')}`;
};
export const asText = (sentences) => `${sentences.map((s) => `${clock(s.start)}  ${s.text}`).join('\n')}\n`;
export const asSubtitles = (sentences) => sentences.map((s, i) => `${i + 1}\n${stamp(s.start, ',')} --> ${stamp(Math.max(s.end, s.start + 0.5), ',')}\n${s.text}\n`).join('\n');
