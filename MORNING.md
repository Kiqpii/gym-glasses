# Good morning

> This is the report of the first night. The newest one is [DONE.md](DONE.md), and its merge link includes everything here.

All 20 new apps and all emulator changes are built, and each one passed its test in a real browser (Chromium). They are on the branch `night-apps`. Nothing is live until you merge.

## How to merge

1. Open [this page](https://github.com/Kiqpii/gym-glasses/compare/main...night-apps?expand=1).
2. Click **Create pull request**, then **Merge pull request**, then **Confirm merge**.
3. Wait two minutes and open **https://kiqpii.github.io/gym-glasses/emulator/** in Chrome or Edge on your computer.

## The 5 apps to try first

1. **Say It Right** - no video needed. Type `3/4 cup cheese` under "Someone says" and click **Say it**.
2. **Catch-Up** - no video needed. Paste five lines of talk at once and watch them come one by one.
3. **Shot Check** - use any walking video. Press at a calm moment, then during a fast turn.
4. **Last Seen** - use a video of somebody walking through a home. Free, but the first start loads about 19 MB.
5. **Bright Side** - use an outdoor video with sky and shade. Leave the display in the middle.

## Top 10 complaints, and the app that answers each

Ranked by the number of separate sources. Links and dates are in [RESEARCH.md](RESEARCH.md).

| # | Complaint | Try | Honest limit |
|---|---|---|---|
| 1 | The AI is wrong but sounds sure | **Second Look** (AI), Say It Right, Last Seen | Two equal answers can both be wrong |
| 2 | Hard to read in light, or in parts of the display | **Bright Side**, Fit My Eye | If everything is white, no text helps |
| 3 | Stops working without saying so | **Link Light** | Notices it, cannot repair it |
| 4 | Battery runs out | **Still Saver** | Counts skipped pictures, not battery hours |
| 5 | Noise breaks captions | **Too Loud?**, Say Again | The loudness limits are rough guesses |
| 6 | Fiddly controls | **Button Coach** | Only useful on a real button |
| 7 | Text comes in a rush, or vanishes | **Catch-Up**, Number Lock | |
| 8 | You cannot see what the camera sees | **Shot Check**, Aim Assist | Aim Assist knows 80 kinds of things |
| 9 | Captions do not show who speaks | **Turn Lines**, Question Catcher | You mark your own lines; it cannot tell voices apart |
| 10 | People do not know they are filmed | **Ask First** | Works only if the wearer uses it |

Three more answer complaints further down the list: **Eye Rest** (eye strain), **Told Me** (forgotten instructions) and **Word for Word** (AI, for summaries instead of the text).

## New in the emulator

- **Paste app code:** paste code and run it at once. Only paste code you trust.
- **Record presses / Replay presses:** repeats your presses and typed lines at the same moments. It first shows how many AI questions are possible.
- **Someone says:** type what people say. Real speech recognition is not built in, so these apps need your typing: Turn Lines, Catch-Up, Question Catcher, Say Again, Number Lock, Told Me and Say It Right.
- **Realistic Halo:** 640 x 480, 1 picture per second, 1 second late, pixel letters. The speed is an estimate. Small text gets very small.
- **Claude Haiku 5.5** is the standard AI model. If you saved Settings before, your old choice stays until you change it there.
- The app list shows the complaint behind each app, with a link.
- **Fixed on the way:** the first camera picture after loading a video could be black. Apps now also cannot load anything from other websites.

## What was skipped

- **No app was skipped,** and no backup idea was needed. 20 of the 40 ideas were not built; each has its reason in [NIGHT_PLAN.md](NIGHT_PLAN.md).
- **Reddit** gave nothing readable, so no Reddit complaint is quoted. YouTube comments were not checked.
- I read search extracts, not whole pages. A few links are marked "check it".

## What was never tested

- **No app has seen a real first-person video.** The tests used generated pictures and sounds, and one photo of a coffee cup. Expect to adjust the limits in Shot Check, Still Saver, Too Loud?, Bright Side and Aim Assist.
- **No real AI was asked.** Second Look and Word for Word only met a fake AI, so how good the answers are is unknown.
- **The voice:** the test browser has none. I checked the words, not the sound.
- **Safari, Firefox, the live website and real Halo glasses.**
- **Real users:** nobody with hearing loss, low vision or eye strain has tried these.

No app identifies people, records secretly, or judges medicine, allergies or food safety.
