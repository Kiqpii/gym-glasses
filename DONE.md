# Done

## Newest: the emulator as a finished product

- **New look** for computer, tablet and phone, light and dark, with a welcome screen instead of a black box.
- **One-click demos** for all 24 apps. They need no video, download or key.
- **App gallery** with search. The glasses buttons say what they do in the chosen app.
- **Developer tools** (log, camera settings, test videos, paste code) are hidden until you ask for them.
- **Also new:** full screen, "Dim behind the text", a help window, a licences page, safer delete buttons, and it can be installed.
- **Checked:** all 36 test videos pass on the new page with real speech recognition, all 24 demos play, and about 1650 random clicks caused no error. Not checked: real phones, a real webcam, and real AI answers.
- **Firefox and Safari:** the ten most important things work in Firefox 155 and Safari 27.2 on a Mac. Safari ran on GitHub's virtual Macs, and in most runs their graphics were broken; there the three steps that need camera pictures are skipped, and the log says so.
- **iPhone:** only partly checked, in a simulator. The page opens and plays videos. Buttons, recording and speech could not be tested there.
- **Phone screens:** the same things, plus double presses and turning the phone, are tested with taps in the browser engines of Android Chrome and iPhone Safari. These are not the real phones.
- **Bugs this found, now fixed:** on an iPhone no video opened, and some iPhones cannot play the demo videos, so there is now an MP4 copy of each. On a slow connection, pressing a button too early caused an error. Where the graphics of a browser do not work, the page now says so.

Your emulator now understands speech by itself, has 36 test videos, and contains your gym app. Everything is on the branch `speech-and-videos`. **Nothing is live until you merge.**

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
- **36 test videos** under "Test videos": an easy one and a hard one for each of 18 apps, with the expected result beside the real one.
- **Glasses Gym** in the emulator, with the same rules as your phone app.
- **Ask First** takes no photo without a yes, and deletes it after a late "no".
- **Quick speech**: 101 MB, English only, with at least twice as many mistakes.
- **Realistic Halo** now also delays speech by 4.5 seconds.
- **Better speech apps.** All prepared sentences work except one with a wrong answer key. New ones are harder: on 30 sentences they had never seen, Told Me got all 30 right at the first try. Number Lock got 29, and all 30 on one retake with new sentences.
- **Say Again** notices when a horn or a drill drowns the end of a sentence.

## Scores

| | Before | Now |
| --- | --- | --- |
| Drawn test videos passed | 31 of 34 | **36 of 36** |
| Checks on drawn videos | 87 of 91 | 103 of 103 |
| Checks on real recordings of real people | 50 of 68 | **62 of 68** |

The real recordings are the better guide: the drawn videos are cleaner than life. Details are in [TEST_REPORT.md](TEST_REPORT.md), and the result for each of the 13 improvements is in [IMPROVE.md](IMPROVE.md).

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

- **Crowds.** Strangers behind the speaker are still written down, about a third fewer words than before. One or two people talking behind the speaker are still written down in full.
- **Told Me** gets roughly 1 in 25 difficult new sentences wrong, **Number Lock** about 1 in 75 ordinary ones and 1 in 20 unusual ones. They follow hand-written language rules, and those never cover everything people say.
- **Cut-off sentences.** The speech model can turn half a word into a whole one. Say Again now hears a steady noise there, but not every kind of noise.
- **Who is speaking** is not shown. I tried it, and with one microphone in the room it was right only 68% of the time.
- **Underlined words** find only about a third of the mistakes.
- **Speed.** Without a graphics card, 30 seconds of video took 15 seconds here. Older computers will be slower.

## What you must test yourself

1. **Your own videos**, above all with real people talking in a real kitchen, street or shop.
2. **Your computer's graphics card.** It should make speech much faster, but I had none. If text looks wrong, switch off the graphics card option in Settings.
3. **A real webcam and microphone** in live mode.
4. **Real AI answers** in Second Look and Word for Word. The test videos use answers I wrote in advance.
5. **Your phone.** The iPhone was only partly tested, in a simulator. Android not at all.
6. **The live website** after merging, and real Halo glasses one day.
