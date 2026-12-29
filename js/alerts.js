// Phone extras: sound, vibration and keeping the screen awake.
// Each one quietly does nothing where the phone does not support it.
let audio = null;

/** Phones only allow sound after a tap, so this runs on every tap. */
export function unlockAudioOnTap() {
  const unlock = () => {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (!audio) {
      audio = new Context();
      // Beep over the user's music instead of stopping it.
      try { if (navigator.audioSession) navigator.audioSession.type = 'transient'; } catch { /* optional */ }
      const silent = audio.createBufferSource();
      silent.buffer = audio.createBuffer(1, 1, 22050);
      silent.connect(audio.destination);
      silent.start();
    }
    // iPhones also pause audio after a call or a screen lock.
    if (audio.state !== 'running') audio.resume().catch(() => {});
  };
  for (const type of ['touchend', 'pointerup', 'click', 'keydown']) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  }
}

export async function beep() {
  if (!audio) return;
  if (audio.state !== 'running') {
    // Give up quickly, so a blocked beep does not sound at some random later tap.
    await Promise.race([audio.resume().catch(() => {}), new Promise((r) => setTimeout(r, 500))]);
    if (audio.state !== 'running') return;
  }
  [0, 0.25, 0.5].forEach((offset, i) => {
    const start = audio.currentTime + offset;
    const length = i === 2 ? 0.35 : 0.15;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = 'square';
    tone.frequency.value = i === 2 ? 1320 : 990;
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.5, start + 0.01);
    volume.gain.setValueAtTime(0.5, start + length - 0.03);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
    tone.connect(volume).connect(audio.destination);
    tone.start(start);
    tone.stop(start + length);
  });
}

export function vibrate() {
  try { navigator.vibrate?.([200, 100, 200, 100, 400]); } catch { /* optional */ }
}

let wakeLock = null;
let wantAwake = false;
let requesting = false;

/** Safe to call often. The phone drops the lock whenever the app is hidden. */
export async function keepAwake(on) {
  wantAwake = on;
  if (!on) {
    wakeLock?.release().catch(() => {});
    wakeLock = null;
    return;
  }
  if (wakeLock || requesting || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  requesting = true;
  try {
    const lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { if (wakeLock === lock) wakeLock = null; });
    if (wantAwake) wakeLock = lock;
    else lock.release().catch(() => {});
  } catch { /* e.g. battery saver */ } finally {
    requesting = false;
  }
}
