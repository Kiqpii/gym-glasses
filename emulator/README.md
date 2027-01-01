# Glasses Emulator

Try smart-glasses apps on your computer, using a first-person video as the glasses camera.

Use an up-to-date Chrome, Edge, Safari or Firefox on a computer. All tests run in Chromium, the browser Chrome is built on. The most important parts are also tested in Firefox and in Safari on a Mac. On an iPhone it opens and plays videos, but it was only tried in a simulator, never on a real phone.

## Using it

1. Click **Watch a demo**, or **All 24 apps** to choose another app. Its demo starts by itself. Demos need no video, download or key: their speech, presses and AI answers were written in advance.
2. To try an app on your own video, click **Open a video**, or drop a file on the page.
3. Use the glasses button: **Press**, **Double press** or **Hold** (keys 1, 2 and 3). The buttons say what they do in this app. Space plays and pauses, F is full screen, M is the sound.
4. Drag the display to move it. Drag its corner to resize it. **Dim behind the text** makes it easier to read; real glasses do not do that.
5. **Speech:** apps about conversations need the speech of your video as text. Click **Download and transcribe** the first time (546 MB, once), or **Quick try** (101 MB, English only, more mistakes). After that it starts by itself, and each video is done only once. Click a time to jump there, or **Correct** to repair a line. You can also type lines yourself.
6. **As slow as real Halo glasses** makes the camera slow and late, the letters blocky, and speech 4.5 seconds late. The camera speed is an estimate. Try every app with it before you believe in the app.
7. The round red-dot button records the video with the display on top. Keep the page visible while recording.

Jumping to another place in the video starts the app again from zero.

## Developer tools

This button shows the parts that most people do not need:

- **What the app's camera receives**, with its size, speed and delay.
- **Log:** messages and errors of the app.
- **Paste app code:** see below.
- **Test videos:** choose an app, then clip A (easy) or B (hard). It shows what should happen beside what really happened, with real speech recognition. The clips are drawn and the voices are from a computer, so this is not proof of real life.
- **Repeat presses:** **Record presses**, then **Replay presses**, repeats your presses and typed lines at the same moments of the video. Before it starts, it shows how many AI questions that could cost.

## The apps

The five **Favourites** come first and are tested hardest:

- **Glasses Gym:** counts your sets and times the rest, like the phone app. Your exercises are listed at the top of `apps/glasses-gym/app.js`.
- **Catch-Up:** reads fast speech one line at a time.
- **Told Me:** turns spoken instructions into steps.
- **Number Lock:** keeps the numbers people say.
- **Ask First:** asks people before it takes a photo, and accepts only a clear yes.

Three simple examples:

- **Hello:** text, the button and a timer.
- **Object Labels:** names what it sees. Free. The first time, it loads about 19 MB.
- **Cooking Assistant:** press to ask an AI about the picture. Needs an API key.

Most other apps answer a real complaint of glasses owners. The page shows the complaint with a link, and [RESEARCH.md](../RESEARCH.md) lists them all.

**Paste app code** runs code you paste at once, in the same protected way as the other apps. Only paste code you trust: it can see your video and, if it asks the AI, use your key.

## The API key

Click **Settings** and paste an Anthropic API key. You make one at [platform.claude.com](https://platform.claude.com/settings/keys), which is paid separately from a Claude subscription. Set a low spending limit there.

- The key is saved in this browser only and sent only to Anthropic. Anyone using this browser profile can use it. **Delete my key** removes it.
- The AI is asked once per button press, never by itself. The counter at the top shows how often. The cost in Settings is an estimate; the real amount is on the Anthropic website.
- Only the one picture is sent. The video never leaves your computer.

## Speech

- It is free, needs no key, and the sound never leaves your computer.
- **Accurate** listens to the whole video before it plays. **Quick** does the same with a small model. For your webcam there is **Live**: a small model (101 MB, English only), or the accurate one with more delay.
- The language is found by itself. You can also choose it, for example English, French, Polish or Arabic. Some apps understand only English, and the page says so.
- After the download it also works without internet. **Settings** has buttons to delete the model and saved transcripts.
- It makes mistakes, most of all in noise and when people talk at once. [SPEECH.md](../SPEECH.md) has the measurements.

## Good to know

- iPhone videos (HEVC) do not play in every browser. If yours does not, convert it to MP4 (H.264).
- Recordings contain the video's sound, but not the spoken text. Browsers do not allow that.

## New apps

Ask Claude: "make an app that does X". The instructions are in [CLAUDE.md](../CLAUDE.md). What will differ on real glasses is in [HALO.md](HALO.md).
- The parts made by others are listed in [licences.html](licences.html).
