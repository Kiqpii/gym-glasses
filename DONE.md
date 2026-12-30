# Done

Your emulator now understands speech by itself, and has 34 test videos. Everything is on the branch `speech-and-videos`. **Nothing is live until you merge.**

## How to merge

This includes the 20 apps from last time, so you only need to merge once.

1. Open [this page](https://github.com/Kiqpii/gym-glasses/compare/main...speech-and-videos?expand=1).
2. Click **Create pull request**, then **Merge pull request**, then **Confirm merge**.
3. Wait two minutes and open **https://kiqpii.github.io/gym-glasses/emulator/** in Chrome or Edge on your computer.

## What works

- **Speech from your videos.** Free, no key, and the sound stays on your computer. The whole video is turned into text before it plays, and each sentence reaches the app at the right moment.
- **Live speech** for your webcam, with the real delay shown.
- **A transcript** you can click, correct and save. Doubtful words are underlined.
- **English, French, Polish and Arabic**, found automatically or chosen by you. The page says which apps know only English.
- **34 test videos** under "Test videos": an easy one and a hard one for each of 17 apps, with the expected result beside the real one.
- **Better speech apps.** Of 70 messy sentences, 27 worked before and all 70 work now. Of 35 new ones written afterwards, 32 worked on the first try.

## Scores on the test videos

| | First run | After fixing real bugs once |
| --- | --- | --- |
| Clips where everything passed | 29 of 34 | **31 of 34** |
| Single checks | 84 of 91 | **87 of 91** |

**This is not proof of real life:** the pictures are drawn and the voices come from a computer. Three clips still fail: two because speech was misheard, and one because my own answer key was wrong. I did not change it. Details and pictures are in [TEST_REPORT.md](TEST_REPORT.md).

## How good the speech is

Measured on recordings of real people. Wrong words out of 100, before and after my improvements:

| | Before | After |
| --- | --- | --- |
| Quiet | 3.3 | 3.3 |
| Noisy | 2.0 | 1.5 |
| Fast | 8.2 | 8.7 |
| Accented | 12.9 | 12.9 |
| Two people at once | 12.6 | 12.4 |
| Meeting, microphone across the room | 16.9 | 17.3 |
| Long recordings, closest to a video | 12.5 | 11.9 |

The model does nearly all the work. My additions mainly stop made-up words in long videos, and did not help everywhere. More in [SPEECH.md](SPEECH.md).

## Download sizes

Each is downloaded only when you need it, then kept in your browser.

| | Size |
| --- | --- |
| Accurate speech model | 546 MB |
| Small live model, English only | 101 MB |
| Object detection | about 19 MB |
| One test video | below 3 MB |

## What is still weak

- **Crowds.** Strangers behind the speaker are written down too.
- **Cut-off sentences.** The speech model can turn half a word into a whole one, so Say Again may not notice that something is missing.
- **Who is speaking** is not shown. I tried it, and with one microphone in the room it was right only 68% of the time.
- **Underlined words** find only about a third of the mistakes.
- **Speed.** Without a graphics card, 30 seconds of video took 15 seconds here. Older computers will be slower.

## What you must test yourself

1. **Your own videos**, above all with real people talking in a real kitchen, street or shop.
2. **Your computer's graphics card.** It should make speech much faster, but I had none. If text looks wrong, switch off the graphics card option in Settings.
3. **A real webcam and microphone** in live mode.
4. **Real AI answers** in Second Look and Word for Word. The test videos use answers I wrote in advance.
5. **Safari and Firefox.** I only tested Chromium, the browser Chrome is built on.
6. **The live website** after merging, and real Halo glasses one day.
