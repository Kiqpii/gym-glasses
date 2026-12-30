// Starts, watches and stops the app thread, and passes messages both ways.
const PING_EVERY_MS = 1000;
const MISSED_PINGS = 5;

/**
 * services: { [requestName]: (data, run) => answer }. `run` is this start of
 * the app: run.signal is aborted when it stops, run.emit(name, data) sends an
 * event to the app.
 */
export function createAppHost({ services, onSend, onCrash, onStop }) {
  let run = null;

  function stop() {
    if (!run) return;
    const old = run;
    run = null;
    old.controller.abort();
    clearInterval(old.watchdog);
    old.worker.terminate();
    onStop();
  }

  function start(url) {
    stop();
    const worker = new Worker(new URL('./app-worker.js', import.meta.url), { type: 'module' });
    const controller = new AbortController();
    const me = {
      worker,
      controller,
      signal: controller.signal,
      emit(name, data, transfer = []) {
        if (run === me) worker.postMessage({ type: 'event', name, data }, transfer);
      },
    };
    run = me;

    function crash(message, stack = '') {
      if (run !== me) return;
      stop();
      onCrash(message, lineNumber(stack));
    }

    let missed = 0;
    function startWatchdog() {
      me.watchdog = setInterval(() => {
        missed += 1;
        if (missed > MISSED_PINGS) crash('The app froze (probably an endless loop), so it was stopped.');
        else worker.postMessage({ type: 'ping' });
      }, PING_EVERY_MS);
    }

    worker.addEventListener('error', (event) => {
      event.preventDefault();
      crash(event.message || 'The app could not be started.');
    });
    worker.addEventListener('message', async ({ data: message }) => {
      if (run !== me) return;
      // Only an answer to a ping proves it is alive: a stuck app can still log.
      if (message.type === 'pong') {
        missed = 0;
      } else if (message.type === 'ready') {
        startWatchdog();
        worker.postMessage({ type: 'start', url });
      } else if (message.type === 'crash') {
        crash(message.message, message.stack);
      } else if (message.type === 'send') {
        onSend(message.name, message.data, me);
      } else if (message.type === 'request') {
        const answer = { type: 'response', id: message.id };
        let transfer = [];
        try {
          answer.value = await services[message.name](message.data, me);
          if (answer.value?.bitmap) transfer = [answer.value.bitmap];
        } catch (error) {
          answer.error = error.message || String(error);
        }
        if (run === me) worker.postMessage(answer, transfer);
      }
    });
  }

  return {
    start,
    stop,
    emit: (name, data, transfer) => run?.emit(name, data, transfer),
    get running() { return run !== null; },
  };
}

function lineNumber(stack) {
  const match = /app\.js[^:\s]*:(\d+)/.exec(stack);
  return match ? Number(match[1]) : null;
}
