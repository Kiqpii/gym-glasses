# Plan: speech recognition, better speech apps, 34 test videos

Started 30 December 2026 on the branch `speech-and-videos`. A box is ticked only when it was really done and checked.

`night-apps` was not merged into `main` yet, so this branch holds both. Merging it brings everything.

## Part 1: speech recognition
- [ ] 1.1 Compare at least 3 models by measurement; write SPEECH.md
- [ ] 1.2 Accurate mode: whole video before playing, WebGPU or slower fallback, progress, cancel
- [ ] 1.3 Live mode: small fast model for the webcam, shows the real delay
- [ ] 1.4 Voice detection, sentences, word times, noise; no invented text in silence or music
- [ ] 1.5 Languages: automatic, English, French, Polish, Arabic; say which apps know only English
- [ ] 1.6 Each sentence reaches `speech.onText` when it ends in the video; seek, restart, replay in sync, never twice
- [ ] 1.7 Transcript panel: time, text, uncertain words, click to jump, correct, export, saved once per video
- [ ] 1.8 Typing box stays; speaker separation tried and measured
- [ ] 1.9 Model loads only when needed, shows its size, works offline afterwards; security rules opened only for its address
- [ ] 1.10 Word error rate on quiet, noisy, fast, accented, overlapping speech; improved and measured again
- [ ] 1.11 Full suite passes

## Part 2: speech apps
- [ ] 2.1 Ten messy test sentences for each of the 7 speech apps, written before the fixes
- [ ] 2.2 Told Me, Number Lock, Say Again, Say It Right and the others fixed; passes before and after
- [ ] 2.3 Full suite passes

## Part 3: 34 test videos
- [ ] 3.1 Answer keys, written before running any app
- [ ] 3.2 Drawing engine, voices and sounds
- [ ] 3.3 Clip A and B for 17 apps, every one looked at, weak ones redone
- [ ] 3.4 "Test videos" menu with the expected result beside the real one
- [ ] 3.5 Full suite passes

## Part 4: report
- [ ] 4.1 First run of every app on both clips
- [ ] 4.2 Real bugs fixed once, second run
- [ ] 4.3 TEST_REPORT.md with both scores

## Finish
- [ ] CLAUDE.md updated
- [ ] DONE.md written
