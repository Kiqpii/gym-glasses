# 13 improvements, and the exam for each

Each point is done only when its exam is passed. The exams were written before the work.

| # | Point | Exam |
| --- | --- | --- |
| 1 | Ask First can photograph after a "no" | A photo needs a spoken yes or a second press. Silence gives no photo. A "no" that arrives up to 10 seconds late deletes the photo. Works in English, French, Polish and Arabic. Tested with speech arriving 4.5 seconds late. |
| 2 | No test with real videos | Real first-person footage of real people with a licence that allows it, answer keys written from watching it, every fitting app run on it, results in TEST_REPORT.md. The owner's own videos stay the last step. |
| 3 | Not live | The branch merges into main without conflicts, the site works from a clean copy in the subfolder, automatic tests pass on GitHub. Merging is the owner's click. |
| 4 | No gym app in the emulator | "Glasses Gym" app: same rules as the phone app, survives a restart, clips A and B pass. |
| 5 | Speech arrives too early | "Realistic Halo" delays speech by the measured time. Tested. |
| 6 | Strangers in a crowd are written down | Fewer background sentences in the crowd clips, and no more than 0.3 points extra word errors on any held-out group of real recordings. |
| 7 | Too many apps, none proven | 5 favourites are listed first. Each passes a new, unseen set of at least 15 hard cases or a full workout. |
| 8 | 546 MB first download | A "Quick" choice of 101 MB for loaded videos, tested in a real browser, with its weaker accuracy stated. |
| 9 | Too Loud uses guesses | Limits come from measured caption errors in real noise, and the owner can calibrate a place. |
| 10 | Tests run only by hand | GitHub runs all tests on every push, and the run is green. |
| 11 | Crowded page | Tabs under the video. Works by keyboard and in a narrow window. |
| 12 | One long app list | Apps are in named groups. |
| 13 | Stiff people, equal shop windows | People shift, blink, breathe and gesture; each kind of shop has its own window. Every clip looked at again, weak ones redone. |

Then: all clips run again, the full suite passes, and both are reported honestly.
Answer keys are never changed. A clip that does not show what its key says may be redrawn, and that is reported.

# Results

| # | Result | |
| --- | --- | --- |
| 1 | Passed | No photo without a yes or a second press. A late "no" deletes the photo for 12 seconds. Four languages, 81 tests. |
| 2 | Passed | 68 checks on 44 runs with real recordings. First 50 passed, now 56. No gym and no café among them. |
| 3 | Passed | Merges without conflicts, works from a clean copy, green on GitHub. The merge itself is the owner's click. |
| 4 | Passed | 300 random workouts behave exactly like the phone app. Both gym clips pass. |
| 5 | Passed | Realistic Halo delays speech by 4.5 seconds. |
| 6 | **Partly** | 29% fewer strangers' words in mixtures of real recordings, and real speech lost almost nothing (at most 0.04 points). But of the drawn crowd clips only one got better, from 80 to 61 words. Catch-Up B still fails. |
| 7 | **Partly** | The gym app, Ask First and Catch-Up pass. Told Me and Number Lock pass every set except one wrong key, but only after fixing. On the last sentences they had never seen, Number Lock got 9 of 10 and Told Me 10 of 15 at the first try. |
| 8 | Passed | Quick: 101 MB, English. It makes at least twice as many mistakes, and the page says so. |
| 9 | Passed, with a doubt | Limits come from measured caption errors, and a double press calibrates a place. On two real recordings it says GOOD where I expected worse. |
| 10 | Passed | Every push is tested on GitHub. |
| 11 | Passed | Tabs, keyboard and narrow window are tested. |
| 12 | Passed | Five groups, favourites first. |
| 13 | Passed | People, shops and hands drawn again, all 36 clips made anew. Some shops still repeat along a street. |

Drawn clips: 34 of 36 pass, 100 of 103 checks. The two failures are misheard speech. Details: [TEST_REPORT.md](TEST_REPORT.md).
