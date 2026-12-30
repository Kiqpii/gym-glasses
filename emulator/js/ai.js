// ai.ask(): sends ONE picture to Claude. The key stays in this browser and is
// only ever sent to api.anthropic.com. Apps never see it.
const URL_MESSAGES = 'https://api.anthropic.com/v1/messages';
const SETTINGS_KEY = 'glasses-emulator:ai';
const USAGE_KEY = 'glasses-emulator:ai-usage';
const PRESS_VALID_MS = 15000;
const TIMEOUT_MS = 60000;

// Dollars per million tokens. Used for the estimate only.
export const MODELS = {
  'claude-opus-5-6': { name: 'Claude Opus 5.6 (best answers)', input: 4, output: 20, fallback: true },
  'claude-sonnet-5-6': { name: 'Claude Sonnet 5.6 (half the price)', input: 2, output: 10, fallback: true },
  'claude-haiku-5-5': { name: 'Claude Haiku 5.5 (cheapest)', input: 0.1, output: 0.5, fallback: false },
};
const DEFAULT_MODEL = 'claude-haiku-5-5';

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) ?? {}; } catch { return {}; } };

export function createAi({ onUsage, log }) {
  let pressedAt = -Infinity;

  function settings() {
    const { key = '', model } = read(SETTINGS_KEY);
    return { key, model: MODELS[model] ? model : DEFAULT_MODEL };
  }
  function usage() {
    const { calls = 0, dollars = 0 } = read(USAGE_KEY);
    return { calls, dollars };
  }
  function addUsage(calls, dollars) {
    const now = usage();
    localStorage.setItem(USAGE_KEY, JSON.stringify({ calls: now.calls + calls, dollars: now.dollars + dollars }));
    onUsage(usage());
  }

  async function ask({ jpeg, question, maxWords }, signal) {
    const { key, model } = settings();
    if (!key) throw new Error('No API key yet. Open Settings and paste your key.');
    // One call for each press, soon after it. This is what keeps costs in hand.
    if (performance.now() - pressedAt > PRESS_VALID_MS) {
      throw new Error('The AI can only be asked once for each button press, within 15 seconds of it.');
    }
    pressedAt = -Infinity;

    const { input, output, fallback } = MODELS[model];
    const data = await toBase64(jpeg);
    const headers = {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2026-10-21',
      'anthropic-dangerous-direct-browser-access': 'true',
    };
    const body = {
      model,
      max_tokens: 4000,
      output_config: { effort: 'low' },
      system: `Your answer is shown on the tiny display of smart glasses. Reply in plain text without formatting, in at most ${maxWords} words. Say so if you cannot tell from the picture.`,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } },
          { type: 'text', text: question },
        ],
      }],
    };
    if (fallback) {
      // If a safety filter stops a harmless question, another model answers it.
      headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
      body.fallbacks = 'default';
    }

    signal.throwIfAborted();
    addUsage(1, 0);
    log(`Sent 1 picture (${Math.round(jpeg.size / 1024)} KB) to the AI.`);
    let response;
    let answer;
    try {
      response = await fetch(URL_MESSAGES, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
      });
      answer = await response.json().catch(() => ({}));
    } catch (error) {
      if (error.name === 'TimeoutError') throw new Error('The AI took too long to answer.');
      if (error.name === 'AbortError') throw new Error('The question was cancelled.');
      throw new Error('Could not reach the AI. Check your internet connection.');
    }
    if (!response.ok) throw new Error(explain(response.status, answer.error?.message, key));

    const tokens = answer.usage ?? {};
    addUsage(0, ((tokens.input_tokens ?? 0) * input + (tokens.output_tokens ?? 0) * output) / 1e6);
    if (answer.stop_reason === 'refusal') throw new Error('The AI declined to answer this question.');
    const text = (answer.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    if (!text) throw new Error('The AI gave an empty answer. Try again.');
    return text;
  }

  /** For test videos: the same rule of one question for each press, but nothing is sent and nothing is counted. */
  async function pretend(answer, signal) {
    if (performance.now() - pressedAt > PRESS_VALID_MS) {
      throw new Error('The AI can only be asked once for each button press, within 15 seconds of it.');
    }
    pressedAt = -Infinity;
    await new Promise((resolve) => setTimeout(resolve, 1200)); // about as long as a real answer
    signal.throwIfAborted();
    log('Test video: a pretend AI answered. Nothing was sent.');
    return answer();
  }

  return {
    ask,
    pretend,
    settings,
    usage,
    /** Call for every press of the glasses button. */
    buttonPressed() { pressedAt = performance.now(); },
    reset() { pressedAt = -Infinity; },
    save: ({ key, model }) => localStorage.setItem(SETTINGS_KEY, JSON.stringify({ key: key.trim(), model })),
    forgetKey: () => localStorage.setItem(SETTINGS_KEY, JSON.stringify({ model: settings().model })),
    resetUsage() { localStorage.removeItem(USAGE_KEY); onUsage(usage()); },
  };
}

function explain(status, detail = '', key = '') {
  const safe = detail.replaceAll(key, '[key]');
  if (status === 401) return 'The AI did not accept your API key. Check it in Settings.';
  if (status === 429) return 'Too many questions, or your credit limit is reached. Wait a moment and try again.';
  if (status >= 500) return 'The AI service is busy. Try again in a moment.';
  return `The AI refused the request (${status}). ${safe}`;
}

function toBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
