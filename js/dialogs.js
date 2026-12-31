// The app's own questions and short messages, instead of the browser's pop-ups.
const $ = (id) => document.getElementById(id);

/** Asks a yes/no question. Resolves to true only for a clear yes. */
export function ask(title, text, yes, { danger = false, no = 'Cancel' } = {}) {
  const dialog = $('ask');
  if (dialog.open) return Promise.resolve(false);
  $('ask-title').textContent = title;
  $('ask-text').textContent = text;
  $('ask-text').hidden = !text;
  $('ask-yes').textContent = yes;
  $('ask-no').textContent = no;
  dialog.returnValue = 'no';
  dialog.showModal();
  // Enter must not delete something by accident.
  $(danger ? 'ask-no' : 'ask-yes').focus();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
  });
}

let timer = null;
let undo = null;

/** A short message at the bottom. With onUndo it also offers to take it back. */
export function toast(text, onUndo = null) {
  clearTimeout(timer);
  undo = onUndo;
  $('toast-text').textContent = text;
  $('toast-undo').hidden = !onUndo;
  $('toast').hidden = false;
  timer = setTimeout(hideToast, onUndo ? 8000 : 4000);
}

export function hideToast() {
  clearTimeout(timer);
  $('toast').hidden = true;
  undo = null;
}

$('toast-undo').addEventListener('click', () => {
  const action = undo;
  hideToast();
  action?.();
});

// A tap beside a dialog closes it.
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close('no');
  });
}
