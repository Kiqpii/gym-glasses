// Turns raw "button down / button up" into single, double and long presses.
// Knows nothing about the page, so any physical button can feed it.
export const LONG_PRESS_MS = 600;
export const DOUBLE_PRESS_GAP_MS = 300;

/**
 * @param {{onSingle(at:number):void, onDouble(at:number):void, onLong(at:number):void}} handlers
 *   `at` is when the button was pressed. A single press is only certain after
 *   the double-press gap, so it is reported late but with its true time.
 */
export function createGestures(handlers, clock = defaultClock) {
  let downAt = null;        // button is held since
  let longTimer = null;
  let pendingAt = null;     // a single press waiting to see if a second follows
  let releasedAt = null;
  let singleTimer = null;

  function fireSingle() {
    clock.clear(singleTimer);
    const at = pendingAt;
    pendingAt = null;
    handlers.onSingle(at);
  }

  function fireLong() {
    clock.clear(longTimer);
    const at = downAt;
    downAt = null;
    handlers.onLong(at);
  }

  return {
    down() {
      if (downAt !== null) return;
      const now = clock.now();
      // The phone may have slept through the timer: that press was a single.
      if (pendingAt !== null && now - releasedAt >= DOUBLE_PRESS_GAP_MS) fireSingle();
      if (pendingAt !== null) {
        clock.clear(singleTimer);
        pendingAt = null;
        handlers.onDouble(now);
        return; // the matching up() is ignored because downAt is null
      }
      downAt = now;
      longTimer = clock.set(fireLong, LONG_PRESS_MS);
    },

    up() {
      if (downAt === null) return;
      if (clock.now() - downAt >= LONG_PRESS_MS) return fireLong(); // timer was late
      clock.clear(longTimer);
      pendingAt = downAt;
      releasedAt = clock.now();
      downAt = null;
      singleTimer = clock.set(fireSingle, DOUBLE_PRESS_GAP_MS);
    },

    cancel() {
      clock.clear(longTimer);
      downAt = null;
    },
  };
}

const defaultClock = {
  now: () => Date.now(),
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id),
};
