// BUTTON INPUT for the phone. To use real glasses, write another file with a
// function that calls the same three handlers: onSingle, onDouble, onLong.
import { createGestures } from './gestures.js';

export function connectPhoneButton(element, handlers) {
  const gestures = createGestures(handlers);
  let pointer = null;

  element.addEventListener('pointerdown', (e) => {
    if (pointer !== null || e.button !== 0) return;
    pointer = e.pointerId;
    element.setPointerCapture?.(e.pointerId);
    element.classList.add('is-down');
    gestures.down();
  });

  const release = (action) => (e) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    element.classList.remove('is-down');
    action();
  };
  element.addEventListener('pointerup', release(gestures.up));
  element.addEventListener('pointercancel', release(gestures.cancel));

  // Keyboard, for testing on a computer.
  const isKey = (e) => e.key === ' ' || e.key === 'Enter';
  element.addEventListener('keydown', (e) => {
    if (!isKey(e)) return;
    e.preventDefault();
    if (!e.repeat) gestures.down();
  });
  element.addEventListener('keyup', (e) => {
    if (!isKey(e)) return;
    e.preventDefault();
    gestures.up();
  });
  element.addEventListener('blur', gestures.cancel);

  // Stop iPhone and Android long-press menus, zoom and text selection.
  element.addEventListener('contextmenu', (e) => e.preventDefault());
  element.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
}
