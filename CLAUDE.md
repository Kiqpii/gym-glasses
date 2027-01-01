# CLAUDE.md

The owner is not a developer. Make technical decisions yourself and explain things simply.

This repository is a website on GitHub Pages (branch `main`, root folder). There is no build step, framework or server. All paths must be relative, because the site runs in the subfolder `/gym-glasses/`.

- `/` is **Glasses Gym**, a phone app. See `README.md`. Test with `npm test`.
- `/emulator/` is the **Glasses Emulator**, a computer app that runs smart-glasses apps on a video. The rest of this file is about it.

## Rules

- Never commit videos, recordings or API keys. The only exception is `emulator/test-videos/clips/`, whose clips are drawn by code in this repository.
- Never change an answer key in `emulator/test-videos/studio/script.mjs`, or weaken a test, to make an app pass.
- The sound of a video never leaves the computer. Speech is recognised in the browser.
- Never put an API key in code, logs or error messages.
- An AI call may only follow a press of the glasses button. Do not weaken that check in `emulator/js/ai.js`.
- `emulator/api/glasses.js` must not know about the emulator. Real glasses will use the same file.

## "Make an app that does X"

1. Create `emulator/apps/<folder>/` (lowercase, words joined with `-`) with two files, `manifest.json` and `app.js`.
2. Add the folder name to `emulator/apps/index.json`. Without this it does not show up.
3. Add a test with the folder name to `emulator/tests/app-tests.cjs` and run only that one: `node emulator/tests/browser-test.cjs <screenshot folder> --only=<folder>`. Look at the screenshot `app-<folder>.png`.

To try an idea without making files, the owner can paste the code of `app.js` into "Paste app code" on the page, after a click on **Developer tools**.

`manifest.json`:

```json
{
  "name": "Name in the list",
  "group": "Conversation",
  "icon": "M4 12h16M12 4v16",
  "description": "What it does, in one short sentence.",
  "buttons": { "single": "Next line", "double": "Undo", "long": "Clear" },
  "note": "What it cannot do, if people must know that.",
  "demo": { "clip": "told-me-a", "presses": [{ "at": 5, "kind": "single" }], "ai": ["A pretend answer."] },
  "solves": "Short complaint of glasses owners that it answers",
  "source": "https://link-to-that-complaint",
  "ai": true,
  "speech": true,
  "languages": ["en"]
}
```

`group` is the heading in the app list: `Favourites`, `Conversation`, `Camera, free`, `Camera with AI, paid` or `Glasses and comfort`. Groups and apps appear in the order of `index.json`, so put the folder next to its group. Keep `Favourites` at five: these are tested hardest.

What people see of an app, all without technical words:

- `icon`: an SVG path of lines on a 24 x 24 grid, drawn 2 thick. Look at the others for the style.
- `buttons`: what each press does in this app, at most 35 letters. It stands on the buttons of the page. Leave out a press the app does not use.
- `note` is optional: a limit or a warning, never what the buttons do.
- `demo`: every app needs one, because choosing an app without a video starts it. It plays a clip of `test-videos/clips/`, presses the buttons at these seconds, and gives `ai` as the answers. Nothing is downloaded or asked. An app with its own test clip needs no `demo`: clip A is used, with the words from its script.
- `middle`: true only if the display must sit in the middle of the video, as in `bright-side`.

`solves` and `source` are optional and shown with the app; take them from `RESEARCH.md`, never invent them. `ai` is needed **only** for apps that use `ai.ask`, which refuses to work without it. `speech` is needed for apps that use `speech.onText`: the emulator then turns the speech of the video into text before it plays. `languages` lists the languages an app looks for words in, for example `["en"]`, and shows a warning for others; leave it out if the app works in every language.

`app.js` has one default function. It gets `glasses`, the only thing an app may use. No imports, `fetch`, `document` or `window`.

```js
export default function (glasses) {
  const { display, button } = glasses;
  let count = 0;
  function draw() {
    display.clear();
    display.text(`Count: ${count}`, 128, 110, { size: 36, align: 'center' });
    display.show();
  }
  button.onSingle(() => { count += 1; draw(); });
  draw();
}
```

Good models to copy: `hello` (button, timer), `glasses-gym` (saved state, countdown), `ask-first` (answers from people), `object-labels` (camera, detection), `cooking-assistant` (AI, speaker, errors).

## Glasses API

All `on...`, `timers.after` and `timers.every` functions return a function that stops them.

| Call | What it does |
| --- | --- |
| `display.clear()` | Starts a new picture. The display is 256 x 256, and black is see-through. |
| `display.text(text, x, y, { color, size = 24, align = 'left' })` | One line. `x, y` is the top. `align`: `left`, `center`, `right`. |
| `display.textBox(text, x, y, width, height, { color, size = 24, align = 'center' })` | Wraps, and shrinks to fit. Use it for text of unknown length. |
| `display.rect(x, y, width, height, { color, fill = false, lineWidth = 2 })` | |
| `display.circle(x, y, radius, { color, fill = false, lineWidth = 2 })` | |
| `display.line(x1, y1, x2, y2, { color, lineWidth = 2 })` | |
| `display.show()` | Shows everything drawn since `clear()`. Nothing appears without it. |
| `button.onSingle(fn)`, `onDouble(fn)`, `onLong(fn)` | |
| `await camera.capture()` | The newest picture. Fails after 4 seconds without a video. |
| `camera.onFrame(fn)` | Every new picture. The next one waits until `fn` is finished, so `fn` may be slow. The picture cannot be used after `fn`. |
| `picture.width`, `.height`, `.time` | `time` is seconds in the video. |
| `picture.pixels()` | `{ data, width, height }`, RGBA. |
| `await picture.toJpeg({ quality, maxSide })` | A JPEG `Blob`. |
| `await microphone.record(seconds)` | 1 to 30 seconds. `{ samples: Int16Array, sampleRate: 16000, loudness: 0..1 }`. |
| `microphone.onAudio(fn)` | The same, in pieces of 0.1 second. |
| `speech.onText(fn)` | `fn(text)` gets what a person nearby said, one sentence at a time. It comes when the sentence is finished, by speech recognition or typed in "Type something for the glasses to hear". Expect wrong words, missing or odd punctuation, numbers as digits or as words, and two people in one sentence. Several lines can arrive at once. It does not say who spoke. |
| `await speaker.speak(text)`, `speaker.stop()` | Text-to-speech. |
| `timers.after(ms, fn)`, `timers.every(ms, fn)`, `await timers.wait(ms)` | |
| `await storage.get(key, fallback)`, `storage.set(key, value)`, `storage.remove(key)` | Separate for each app. Survives a restart. |
| `log(...values)` | Shows in the log panel. |
| `await ai.ask(picture, question, { maxWords = 25 })` | Costs money. Works **once per button press**, within 15 seconds. |
| `await ai.detectObjects(picture)` | Free. `[{ label, score, x, y, width, height }]`, best first, positions from 0 to 1. Knows 80 everyday things (COCO), such as person, cup, bowl, knife, spoon, banana, pizza. |

How apps behave:

- An error the app does not catch stops the app and shows in the log. Put `try`/`catch` around `ai.ask` and `camera.capture` and show `error.message`: the messages are written for users.
- Moving to another place in the video, restarting it or loading another one starts the app again from zero. Only `storage` survives. Pausing does not stop the app: the camera keeps seeing the same picture.
- The camera may be slow, and speech late: "As slow as real Halo glasses" gives 1 picture per second, 1 second late, and every sentence 4.5 seconds late. Never let an app do something that cannot be undone in the seconds before a late "no" can arrive (see `ask-first`).
- An app that does not respond for about 5 seconds is stopped.

Design for the display:

- The real display is **round**. Corners are invisible. Keep text between about x 36 and 220 and y 48 and 208.
- With "As slow as real Halo glasses" on, letters are pixels: every letter is as wide as the text is high, in steps of 8. So 184 px fit 7 letters at size 24, 11 at 16. Prefer `textBox`, which shrinks. Letters beyond Western European ones show as `?`; draw arrows with `line`.
- Use sizes of 24 or more, few words and bright colours. Dark colours are almost invisible.

## How the emulator is put together

| File in `emulator/` | Job |
| --- | --- |
| `api/glasses.js` | The API above. Talks to a small "device" object, described at its top. |
| `js/app-worker.js` | The emulator's device. Each app runs in its own thread. |
| `js/app-host.js` | Starts, watches and stops that thread. |
| `js/tabs.js` | The tabs under the video. |
| `index.html`, `css/style.css`, `js/icon.js` | The page and its looks, for light and dark. Colours are the variables at the top of the CSS. The parts with class `tool` show only with **Developer tools** on. |
| `js/gallery.js` | The window with all apps, and its search. |
| `licences.html` | Who made the parts we use. Add every new part there. |
| `privacy.html` | What leaves the computer, when and to whom. Update it with every new outside service. |
| `js/main.js` | Page, video, settings, and the answers to the app's requests. |
| `js/speech/index.js` | Speech: which mode, when the model is loaded, when a sentence reaches the app. |
| `js/speech/worker.js`, `recognize.js`, `segments.js`, `models.js` | Finds voices, recognises them, and cuts the text into sentences. The models and their addresses are in `models.js`. |
| `js/speech/timeline.js`, `panel.js`, `library.js` | Sentences in step with the video, the transcript on the page, and saved transcripts. |
| `vendor/transformers/`, `vendor/silero/` | Our small build of Transformers.js (see `build.mjs` there) and the voice detector. |
| `sw.js`, `js/offline.js` | Work offline, and use several processor cores for speech. |
| `js/test-videos.js`, `check.js` | The demos, the "Test videos" menu, and the judge that compares with the answer key. |
| `test-videos/` | The 36 drawn clips and the code that makes them. See its README. |
| `js/pixel-font.js` | The letters of "As slow as real Halo glasses" (public domain font8x8). |
| `js/display.js`, `camera.js`, `sound.js`, `recorder.js`, `ai.js` | One simulated part each. |
| `js/detector.js`, `detector-worker.js`, `vendor/mediapipe/` | Object detection: Google MediaPipe with EfficientDet-Lite0 (Apache 2.0). |

To add an API call: add it to `api/glasses.js`, answer it in `services` or `onSend` in `js/main.js`, then document it here and in `emulator/HALO.md`.

The page's Content-Security-Policy in `emulator/index.html` only allows contact with this website, `api.anthropic.com`, and Hugging Face (`huggingface.co`, `*.hf.co`), where the speech models are downloaded from. App threads are started from a `blob:` address so that they fall under the same policy; keep it that way. A new outside service must be added there.

## Test

```bash
node emulator/tests/browser-test.cjs
```

It needs Playwright and ffmpeg, takes about three minutes, makes its own test videos and uses a fake AI and a fake speech model, so it costs nothing. The groups `look: …` also check contrast, names and sizes of buttons, on a phone and a laptop, light and dark. Add a folder as the first argument to get screenshots, and `--only=name,name` to run only some groups or apps.

The rules of speech apps and of the judge are tested without a browser:

```bash
node --test emulator/tests/*.mjs
```

**After any change in `emulator/css`, `emulator/js` or `emulator/api`**, give all files their new version number. Without it, visitors can get the new page with the old design for some minutes. A test fails if you forget:

```bash
node emulator/tools/version.mjs
```

```bash
node emulator/tests/update-test.cjs
```

The most important things in another browser (`chromium`, `firefox`, `webkit`, `chromium-phone`, `webkit-phone`; on a Mac also `safari` and `iphone`). GitHub runs all but `iphone` on every push. The iPhone simulator often freezes there, so it is not run automatically:

```bash
node emulator/tests/other-browsers.cjs firefox
```

GitHub runs all of these on every push (`.github/workflows/test.yml`; see the Actions tab). `glasses-gym` must keep the same rules as the phone app: `glasses-gym-test.mjs` compares them.

Speech apps have messy example sentences in `emulator/tests/speech-cases.mjs`. Write new ones **before** changing such an app. Told Me and Number Lock also have 5347 sentences in `emulator/tests/exams/` (`exam-test.mjs`); the ones listed as known there are still wrong, so never remove them. How the speech models were chosen and measured is in `SPEECH.md`; the results of all apps on the test clips are in `TEST_REPORT.md`.
