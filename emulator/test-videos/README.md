# Test videos

36 short first-person clips, two for each app that uses the camera or speech. Clip A is easy, clip B is hard.
Open them in the emulator under **Test videos**.

Everything in them is drawn by code and spoken by a computer. A pass here is **not proof of real life**.

| Where | What |
|---|---|
| `clips/` | The finished clips (WebM, and MP4 for iPhones that cannot play WebM), and `clips.json` with the answer keys in seconds |
| `studio/script.mjs` | Who says what, when a button is pressed, and what the app should show |
| `studio/kit.js`, `scenes.js`, `film.js` | Furniture, people, streets; the 31 places; camera and head movement |
| `studio/sound.py` | Background sounds, all calculated |

The answer keys were written before any app was run on the clips. **Never change a key to make an app pass.**

## Make the clips again

You need Node.js, Python with numpy, scipy and soundfile, Playwright and ffmpeg. `W` is a work folder outside this repository.
Install `three@0.188.0` and `kokoro-js` in it with npm, then:

```bash
node studio/voices.mjs W
```

```bash
python3 studio/sound.py W
```

```bash
node studio/render.cjs W W/raw all
```

```bash
bash studio/encode.sh W clips told-me-a
```

```bash
node studio/list.mjs W clips
```

The fourth command is for one clip: repeat it for each. Drawing all clips takes about an hour on four processor cores.

## Licences

- Drawings, scripts and sounds: made for this project.
- Voices: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0.
- Drawing library: [three.js](https://threejs.org), MIT. It is only needed to make clips, not to watch them.
