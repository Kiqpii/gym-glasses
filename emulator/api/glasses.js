// THE GLASSES API: the only thing apps may use.
//
// This file knows nothing about the emulator. It talks to a "device" object:
//   device.request(name, data, transfer?)  -> Promise with the answer
//   device.send(name, data)                -> no answer
//   device.onEvent((name, data) => ...)    -> things that happen on the glasses
//   device.onFailure(error)                -> an app handler threw
// To run the same apps on real glasses, write another device (see HALO.md).

const LOGS_PER_SECOND = 100;
const SHAPES_PER_PICTURE = 2000;

export function createGlasses(device) {
  const handlers = {};

  /** Runs app code. An error in it stops the app, as it would on a device. */
  async function run(handler, ...args) {
    try {
      await handler(...args);
    } catch (error) {
      device.onFailure(error);
    }
  }

  function listen(name, handler) {
    mustBeFunction(handler, name);
    (handlers[name] ??= new Set()).add(handler);
    return () => handlers[name].delete(handler);
  }

  device.onEvent(async (name, data) => {
    const current = [...(handlers[name] ?? [])];
    if (name !== 'frame') {
      for (const handler of current) run(handler, data);
      return;
    }
    // One camera picture at a time: the next comes when this one is handled.
    const picture = new Picture(data);
    await Promise.all(current.map((handler) => run(handler, picture)));
    picture.bitmap.close();
    device.send('camera.frameDone');
  });

  // ---- Display ----
  let shapes = [];
  function add(shape) {
    if (shapes.length >= SHAPES_PER_PICTURE) {
      throw new Error('Too many shapes on the display. Call display.clear() before drawing a new picture.');
    }
    shapes.push(shape);
  }
  const display = {
    width: 256,
    height: 256,
    /** Start a new, empty picture. */
    clear() { shapes = []; },
    /** One line of text. x, y is the top of the text. */
    text(text, x, y, { color = '#ffffff', size = 24, align = 'left' } = {}) {
      add({ kind: 'text', text: String(text), x: number(x), y: number(y), color, size: number(size), align });
    },
    /** Text that wraps to fit a box, and shrinks if there is too much of it. */
    textBox(text, x, y, width, height, { color = '#ffffff', size = 24, align = 'center' } = {}) {
      add({
        kind: 'textBox', text: String(text), x: number(x), y: number(y),
        width: number(width), height: number(height), color, size: number(size), align,
      });
    },
    rect(x, y, width, height, { color = '#ffffff', fill = false, lineWidth = 2 } = {}) {
      add({ kind: 'rect', x: number(x), y: number(y), width: number(width), height: number(height), color, fill, lineWidth });
    },
    circle(x, y, radius, { color = '#ffffff', fill = false, lineWidth = 2 } = {}) {
      add({ kind: 'circle', x: number(x), y: number(y), radius: Math.abs(number(radius)), color, fill, lineWidth });
    },
    line(x1, y1, x2, y2, { color = '#ffffff', lineWidth = 2 } = {}) {
      add({ kind: 'line', x1: number(x1), y1: number(y1), x2: number(x2), y2: number(y2), color, lineWidth });
    },
    /** Put everything drawn since clear() on the glasses. */
    show() { device.send('display.show', shapes.slice()); },
  };

  // ---- Log ----
  let logWindow = 0;
  let logCount = 0;
  function log(...values) {
    const second = Math.floor(Date.now() / 1000);
    if (second !== logWindow) { logWindow = second; logCount = 0; }
    logCount += 1;
    if (logCount > LOGS_PER_SECOND) return;
    const text = logCount === LOGS_PER_SECOND ? 'Too many log messages: skipping the rest of this second.' : values.map(readable).join(' ');
    device.send('log', text);
  }

  // ---- Timers ----
  const timers = {
    after(ms, handler) {
      mustBeFunction(handler, 'timers.after');
      const id = setTimeout(() => run(handler), number(ms));
      return () => clearTimeout(id);
    },
    every(ms, handler) {
      mustBeFunction(handler, 'timers.every');
      const id = setInterval(() => run(handler), Math.max(10, number(ms)));
      return () => clearInterval(id);
    },
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, number(ms))),
  };

  return Object.freeze({
    display: Object.freeze(display),
    log,
    timers: Object.freeze(timers),

    button: Object.freeze({
      onSingle: (handler) => listen('button.single', handler),
      onDouble: (handler) => listen('button.double', handler),
      onLong: (handler) => listen('button.long', handler),
    }),

    camera: Object.freeze({
      /** The newest picture. You may keep it. */
      capture: async () => new Picture(await device.request('camera.capture')),
      /** Every new picture. It is only valid until your handler finishes. */
      onFrame(handler) {
        const stop = listen('frame', handler);
        device.send('camera.stream', true);
        return () => {
          stop();
          if (!handlers.frame.size) device.send('camera.stream', false);
        };
      },
    }),

    microphone: Object.freeze({
      /** Records 1-30 seconds: { samples: Int16Array, sampleRate, loudness } */
      async record(seconds) {
        const { sampleRate, samples } = await device.request('microphone.record', number(seconds));
        return audio(samples, sampleRate);
      },
      /** Continuous sound in pieces of about 0.1 second. */
      onAudio(handler) {
        const stop = listen('audio', ({ samples, sampleRate }) => handler(audio(samples, sampleRate)));
        device.send('microphone.stream', true);
        return () => {
          stop();
          if (!handlers.audio.size) device.send('microphone.stream', false);
        };
      },
    }),

    speech: Object.freeze({
      /** What somebody near you said, one sentence at a time, as text. */
      onText: (handler) => listen('speech.text', handler),
    }),

    speaker: Object.freeze({
      /** Says the text. Finishes when it has been spoken. */
      speak: (text) => device.request('speaker.speak', String(text)),
      stop: () => device.send('speaker.stop'),
    }),

    storage: Object.freeze({
      /** Kept when the app restarts. Values can be anything JSON can hold. */
      get: async (key, fallback = null) => (await device.request('storage.get', String(key))) ?? fallback,
      set: (key, value) => device.request('storage.set', { key: String(key), value }),
      remove: (key) => device.request('storage.remove', String(key)),
    }),

    ai: Object.freeze({
      /** Asks an AI about one picture. Costs money. One call per button press. */
      async ask(picture, question, { maxWords = 25 } = {}) {
        mustBePicture(picture);
        const jpeg = await picture.toJpeg({ maxSide: 1024 });
        return device.request('ai.ask', { jpeg, question: String(question), maxWords: number(maxWords) });
      },
      /** Finds everyday objects. Free, runs on this computer, no key needed.
       *  Returns [{ label, score, x, y, width, height }], best first.
       *  Position and size go from 0 to 1 (part of the picture). */
      async detectObjects(picture) {
        mustBePicture(picture);
        const bitmap = await createImageBitmap(picture.bitmap);
        return device.request('ai.detectObjects', bitmap, [bitmap]);
      },
    }),
  });
}

/** One camera picture. */
class Picture {
  constructor({ bitmap, time }) {
    this.bitmap = bitmap;
    this.width = bitmap.width;
    this.height = bitmap.height;
    /** Seconds since the start of the video. */
    this.time = time;
  }

  /** RGBA values: { data, width, height } */
  pixels() {
    return this.#draw(this.width, this.height).getImageData(0, 0, this.width, this.height);
  }

  toJpeg({ quality = 0.85, maxSide = Infinity } = {}) {
    const scale = Math.min(1, maxSide / Math.max(this.width, this.height));
    const context = this.#draw(Math.round(this.width * scale), Math.round(this.height * scale));
    return context.canvas.convertToBlob({ type: 'image/jpeg', quality });
  }

  #draw(width, height) {
    const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
    context.drawImage(this.bitmap, 0, 0, width, height);
    return context;
  }
}

/** loudness: 0 is silence, 1 is as loud as possible. */
function audio(samples, sampleRate) {
  let sum = 0;
  for (const s of samples) sum += (s / 32768) ** 2;
  return { samples, sampleRate, loudness: samples.length ? Math.sqrt(sum / samples.length) : 0 };
}

function number(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`Expected a number but got: ${readable(value)}`);
  return n;
}

function mustBeFunction(value, name) {
  if (typeof value !== 'function') throw new Error(`${name} needs a function`);
}

function mustBePicture(value) {
  if (!(value instanceof Picture)) throw new Error('Expected a camera picture from camera.capture() or camera.onFrame()');
}

function readable(value) {
  if (typeof value === 'string') return value;
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  try { return JSON.stringify(value) ?? String(value); } catch { return String(value); }
}
