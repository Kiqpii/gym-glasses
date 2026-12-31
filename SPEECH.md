# Speech recognition in the emulator

Free, no key, and the sound never leaves your computer. This file explains which
model was chosen, how it was measured, and how good it really is.

**In short**

- Accurate mode uses **Cohere Transcribe 2 Nano** (546 MB, once). On clear speech about 2 to 4 words in 100 are wrong. In a meeting recorded from across the room it is about 17.
- Live mode offers a small quick model (**Moonshine Base**, 101 MB, English) or the accurate one with more delay.
- **Quick** mode uses the small model for loaded videos. It makes two to ten times as many mistakes, depending on the noise.
- Automatic language works for English, French, Polish and Arabic, as well as choosing it by hand.
- Speaker separation was tried and **left out**. It was wrong too often.

## How it was measured

Word error rate (WER) counts wrong, missing and added words per 100 real words. Lower is better.
All recordings are **real people**, with free licences. None of them is in this repository.

| Name | What it is | Source |
|---|---|---|
| quiet | read aloud, clear | LibriSpeech test-clean, CC BY 4.0 |
| noisy | the same kind of reading, with real everyday noise mixed in, loud | + DEMAND, CC BY 4.0 |
| overlap | a second voice starts before the first one ends | two LibriSpeech voices mixed |
| meeting | one microphone in the middle of a meeting room | AMI, CC BY 4.0 |
| fast | the fastest speakers, 5.5 to 7.2 words a second | AMI, CC BY 4.0 |
| accented | English with 15 foreign accents, in parliament | VoxPopuli, CC0 |
| chat | relaxed talk with 10 accents | EdAcc, CC BY-SA 4.0 |
| English, French, Polish, Arabic | read aloud | FLEURS, CC BY 4.0 |
| no speech | 58 clips of music, sounds, places and silence. Any text here is invented | MUSAN and DEMAND, CC BY 4.0 |
| long | 2-minute recordings: ten clips with 2 to 10 seconds of music, noise or silence between them | all of the above |

Every group was split in two halves. Settings were chosen on one half ("practice") and the
results below, unless noted, are from the other half ("held out").

## Which model?

The same 166 clips for every model, on the same computer. WER in %.

| Model | Size | Licence | quiet | noisy | overlap | meeting | fast | accented | English | French | Polish | Arabic | invents text in |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Cohere Transcribe 2 Nano** | 546 MB | Apache 2.0 | 2.0 | 2.3 | 12.6 | 17.9 | 8.2 | 11.2 | 2.5 | 4.6 | 5.3 | 8.0 | 1 of 18 |
| Cohere Transcribe 2 | 2.2 GB | Apache 2.0 | 1.3 | 1.5 | 10.0 | 16.1 | 9.2 | 12.5 | 2.1 | 4.4 | 0.8 | 7.0 | 2 of 18 |
| Parakeet TDT v3 | 660 MB | CC BY 4.0 | 1.7 | 2.3 | 28.1 | 20.4 | 9.2 | 18.4 | 3.6 | 3.9 | 6.0 | no Arabic | 0 of 18 |
| Whisper Small | 290 MB | Apache 2.0 | 4.0 | 6.4 | 9.1 | 32.8 | 15.8 | 10.3 | 3.9 | 12.7 | 16.2 | 29.1 | 17 of 18 |
| Whisper Base | 141 MB | Apache 2.0 | 5.0 | 18.0 | 18.9 | 37.2 | 19.9 | 13.4 | 8.2 | 24.0 | 39.1 | 56.5 | 18 of 18 |
| Moonshine Base | 101 MB | MIT | 3.0 | 15.4 | 17.5 | 40.1 | 22.2 | 15.3 | 7.8 | no | no | no | 0 of 18 |

Whisper Large v3 Turbo (729 MB) was stopped halfway because it was several times slower here. On
the groups it finished it scored quiet 2.3, noisy 1.9, overlap 10.8, meeting 28.8, fast 11.1.

**Why Nano:** only the 2.2 GB version is a little better, and that is too big for most
browsers. Nano also gives a time for each word, which Parakeet and Moonshine do not give here.
Each group has 12 to 18 clips in this table, so small differences mean little.

**Speed** in a real browser, without a graphics card: 30 seconds of video took 15 seconds on 3
processor threads. WebGPU is used when there is one. It gave the right text here, but only on a *simulated*
graphics card, so its real speed is **not measured**.

## Before and after

"Before" is the model alone. "After" adds voice detection, loudness that follows the speaker,
cutting at pauses and a check against invented text. Held-out half, WER in %.

| | before | after |
|---|---|---|
| **long recordings** (closest to a video) | **12.5** | **11.9** |
| &nbsp;&nbsp;words added that nobody said | 24 | 14 |
| quiet | 3.3 | 3.3 |
| noisy | 2.0 | 1.5 |
| overlap | 12.6 | 12.4 |
| meeting | 16.9 | 17.3 |
| fast | 8.2 | 8.7 |
| accented | 12.9 | 12.9 |
| chat | not run | 10.7 |
| English / French | 2.2 / 4.1 | 2.7 / 4.1 |
| Polish / Arabic | 4.5 / 6.7 | 3.9 / 6.7 |
| clips without speech that got text | 2 of 29 | 2 of 29 |

On the practice half, long recordings went from 13.1 to 10.9.

**The honest reading:** the model does nearly all the work. The extra steps clearly reduce added
words in long recordings. On short clips that are already cut neatly they change almost nothing,
and meeting and fast speech got slightly worse (a few words, too few to be sure of).

What was tried on the way:

- **First version of voice detection: worse** (13.1 → 18.2 on practice). It did not notice distant voices. Raising quiet voices first fixed that: every real voice then scored above 0.97, and nearly all music and sound clips stayed below 0.35.
- **Noise removal: left out.** Two strengths gave 3.9 instead of 3.6 on noisy speech, and no gain in meetings.
- The held-out half was scored twice: with the first version, and with the final one after that fix.
- **Two clips without speech still get text.** They are recordings of real places, and some seem to hold faint real voices.

- **Strangers in the background are written down too**: see [the crowd filter](#strangers-in-a-crowd).

**Automatic language** (held out): English 2.7, French 4.1, Polish 4.2, Arabic 6.4, so nothing is lost against choosing by hand.
The language named on the page is guessed from the text and can be wrong for very short videos.

**Uncertain words:** 6.6% of words are marked, and 30% of those are really wrong, against 5% of all
words. The marks find 37% of the mistakes, so **an unmarked word can still be wrong**.

## Quick mode

For somebody who does not want to download 546 MB at once. It uses the small model (101 MB, English only)
on the whole video. The same held-out recordings, WER in %:

| | quiet | noisy | fast | accented | overlap | chat | long | meeting |
|---|---|---|---|---|---|---|---|---|
| Quick, 101 MB | 6.4 | 15.5 | 20.4 | 16.9 | 20.9 | 32.4 | 25.5 | 44.9 |
| Accurate, 546 MB | 3.3 | 1.5 | 8.7 | 12.9 | 12.4 | 10.7 | 11.9 | 17.3 |

It is good enough to see how an app works with a clear voice. Do not judge an app by it: use Accurate for that.

## Strangers in a crowd

The model writes down everybody it can hear. These rules take out part of that:

1. The third repeat of a sentence within a minute is dropped: in babble the model can get stuck.
2. A faint sentence that comes back almost the same within 30 seconds is dropped, all copies: the model made it up from the babble.
3. A sentence the model was mostly guessing is dropped when a clear voice nearby was much louder.
4. In a crowd without pauses (recordings of 15 seconds or more), a sentence is dropped if it barely stands above the noise around it **and** the model was unsure or somebody else was clearly closer.

Rules 2 and 3 are new. They were made with other mixtures, then measured once on 28 new ones:

| | before | after |
|---|---|---|
| strangers' words in 28 new mixtures of real voices | 418 | 277 (34% fewer) |
| ... with 12 voices behind the speaker | 101 | 19 |
| ... with 6 voices | 65 | 35 |
| ... with 3 voices | 175 | 146 |
| ... with 1 voice | 77 | 77 |
| wrong words in 100, in these mixtures | 42.1 | 31.4 |
| wrong words in 100, 13 groups of normal recordings | | the same (at most 0.04 more) |

**The honest reading:** it helps in a loud crowd and does no harm, but it does not solve the problem. One or two people
talking behind the speaker are still written down, because nothing in the sound says who is meant for you.
An earlier rule that dropped quiet, uncertain voices was rejected: errors in long recordings rose from 11.9 to between 13 and 39.

## Live mode

Held-out half, WER in %. Delay is from the end of a sentence to its text, on this
computer without a graphics card.

| | long | quiet | noisy | meeting | fast | chat | delay |
|---|---|---|---|---|---|---|---|
| Small model (English) | 25.6 | 5.8 | 16.1 | 41.0 | 17.6 | 28.9 | about 1.6 s |
| Accurate model | 13.9 | 3.6 | 2.8 | 19.4 | 9.0 | 12.3 | about 4.5 s |

The small one is fine for a quiet room. For anything else, choose the accurate one. The page shows
the measured delay beside every line.

## Speaker separation: tried, not kept

Tested on 59 three-minute pieces of real AMI meetings, with the WeSpeaker ResNet34 voice model, and with perfect
sentence borders, which a real video does not have. Share of sentences given to the right person, held out:

| | right person | right number of people |
|---|---|---|
| a microphone on each person | 92% | 57% |
| one microphone in the room (more like glasses) | 68% | 29% |
| calling everybody the same person | 42% | |

One sentence in three with the wrong person is worse than no name at all.

## How it works

1. The sound of the video is made 16 kHz mono (`emulator/js/speech/engine.js`).
2. Quiet voices are raised, and Silero VAD (MIT, in this repository) finds where somebody talks.
3. The model writes down pieces of up to 28 seconds. A piece is dropped if the model was unsure or its second listener heard nothing.
4. Words become sentences, and each one goes to the app when it ends in the video.
5. The transcript is saved in your browser, so each video is transcribed once.

The models come from Hugging Face, in one fixed version, and stay in the browser for offline use.
The security rules allow only `huggingface.co` and its file servers `*.hf.co`. Delete a model in **Settings**.

## Limits

- Videos above 1.9 GB are refused: the browser must hold the file in memory.
- In a crowd, many of the strangers' sentences still appear in the text. The model cannot tell who is talking to you.
- Not tested: a real graphics card, Safari, Firefox, a real microphone, and your own videos.
