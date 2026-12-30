# Glasses Emulator

Try smart-glasses apps on your computer, using a first-person video as the glasses camera.

Use an up-to-date Chrome or Edge on a computer. It was only tested in Chromium, the browser Chrome is built on.

## Using it

1. Click **Load a video**, or drop a file on the page.
2. Choose an app on the right.
3. Use the glasses button: **Press**, **Double press** or **Hold** (keys 1, 2 and 3). Space plays and pauses.
4. Drag the display to move it. Drag its corner to resize it.
5. **Someone says:** type what people near you say, one sentence per line. Apps about conversations use this, because the emulator cannot understand speech by itself.
6. **Record presses**, then **Replay presses**, repeats your presses and typed lines at the same moments of the video. Before it starts, it shows how many AI questions that could cost.
7. **Realistic Halo** makes the camera slow and late and the letters blocky. The speed is an estimate.
8. **Record** saves the video with the display on top. Keep the page visible while recording.

Jumping to another place in the video starts the app again from zero.

## The sample apps

- **Hello:** text, the button and a timer.
- **Object labels:** names what it sees. Free. The first time, it loads about 19 MB.
- **Cooking assistant:** press to ask an AI about the picture. Needs an API key.

Most other apps answer a real complaint of glasses owners. The page shows the complaint with a link, and [RESEARCH.md](../RESEARCH.md) lists them all.

**Paste app code** runs code you paste at once, in the same protected way as the other apps. Only paste code you trust: it can see your video and, if it asks the AI, use your key.

## The API key

Click **Settings** and paste an Anthropic API key. You make one at [platform.claude.com](https://platform.claude.com/settings/keys), which is paid separately from a Claude subscription. Set a low spending limit there.

- The key is saved in this browser only and sent only to Anthropic. Anyone using this browser profile can use it. **Delete my key** removes it.
- The AI is asked once per button press, never by itself. The counter at the top shows how often. The cost in Settings is an estimate; the real amount is on the Anthropic website.
- Only the one picture is sent. The video never leaves your computer.

## Good to know

- iPhone videos (HEVC) do not play in every browser. If yours does not, convert it to MP4 (H.264).
- Recordings contain the video's sound, but not the spoken text. Browsers do not allow that.

## New apps

Ask Claude: "make an app that does X". The instructions are in [CLAUDE.md](../CLAUDE.md). What will differ on real glasses is in [HALO.md](HALO.md).
