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
| 7 | **Passed, Number Lock on its second attempt** | The gym app, Ask First and Catch-Up pass. Mark set beforehand: 30 of 30 new sentences, one try. Told Me got 30. Number Lock got 29, and then 30 on one retake the owner chose. See below. |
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
| 2 | Passed | 68 checks on 44 runs with real recordings. First 50 passed, now 62 (one of them by chance). No gym and no café among them. |
| 3 | Passed | Merges without conflicts, works from a clean copy, green on GitHub. The merge itself is the owner's click. |
| 4 | Passed | 300 random workouts behave exactly like the phone app. Both gym clips pass. |
| 5 | Passed | Realistic Halo delays speech by 4.5 seconds. |
| 6 | Passed, still weak | 34% fewer strangers' words in 28 new mixtures of real voices, and real speech lost almost nothing (at most 0.04 points, 0.3 allowed). The crowd clips have fewer background sentences, and Catch-Up B now passes. One or two people talking nearby are still written down. |
| 7 | **Passed, Number Lock on its second attempt** | The gym app, Ask First and Catch-Up pass. Mark set beforehand: 30 of 30 new sentences, one try. Told Me got 30. Number Lock got 29, and then 30 on one retake the owner chose. See below. |
| 8 | Passed | Quick: 101 MB, English. It makes at least twice as many mistakes, and the page says so. |
| 9 | Passed, with a doubt | Limits come from measured caption errors, and a double press calibrates a place. On two real recordings it says GOOD where I expected worse. |
| 10 | Passed | Every push is tested on GitHub. |
| 11 | Passed | Tabs, keyboard and narrow window are tested. |
| 12 | Passed | Five groups, favourites first. |
| 13 | Passed | People, shops and hands drawn again, all 36 clips made anew. Some shops still repeat along a street. |

## Point 7: the two apps that did not fully pass

Somebody else wrote the sentences and locked them. Each sealed set was run once, on finished apps, before anybody looked at it.

| First try | Told Me | Number Lock |
| --- | --- | --- |
| Earlier | 10 of 15 | 9 of 10 |
| Sealed set 1 | 16 of 20 | 17 of 20 |
| Sealed set 2 | 25 of 30 | 26 of 30 |
| Sealed set 3, after 1080 more practice sentences | **28 of 30** | **29 of 30** |
| Sealed set 4, after 2070 more practice sentences, mark 30 of 30 | **30 of 30, passed** | **29 of 30, missed** |
| Sealed set 5, the one retake, same mark | not needed | **30 of 30, passed** |
| For comparison: last practice batch before set 3 | 264 of 300 | 233 of 240 |
| Last practice batch before set 4, also a first try | 433 of 450 | 228 of 240 |
| Last practice batches before set 5: unusual sentences, then ordinary ones | | 426 and 444 of 450 |

**Pass mark for the next exam, set by the owner before it was written: 30 of 30 for each app, run once.** Every exam that is run is listed here, also the failed ones. After Number Lock missed the mark in the fourth exam, the owner chose one retake for it: 30 new sentences, the same mark, one try. Fixed before that exam was written: the marking now reads "4 2 7 9" and "4279" as the same number, as it already did for "B 4 7 1" and for spoken digits. Fifth sealed exam, the retake (sha256): Number Lock `ec84ffb5d99e…`. Fourth sealed exam, fixed before it was run (sha256): Told Me `55d8c606f905…`, Number Lock `efff92aa16fa…`.

The one miss: "The bike used to cost 890 dollars, but now it's 640 dollars." Number Lock treated the old price as a mistake and showed only the new one. That is fixed now, but the first try counts, so the 29 stays.

Told Me's perfect score has some luck in it: the last practice batch says about 1 in 25 difficult new sentences still goes wrong (Number Lock before set 5: about 1 in 75 ordinary ones, 1 in 20 unusual ones). The marking change made before set 5 did not matter: the score is 30 of 30 with the old marking too. When the apps were frozen for set 4, one older Told Me test was failing ("Set your watch forward an hour, no, sorry, back an hour"). It was repaired after the exam with one small rule.

The misses were then fixed where the fix was general. All 5347 sentences are now permanent tests (`emulator/tests/exams/`); 8 are still wrong and are listed as known gaps. Three more were fixed when the app began to show exact times and spelled codes in digits. It was 25 of 5035: 15 of those were fixed later. A new batch of 300 unseen sentences then gave Told Me 147 of 150 and Number Lock 150 of 150, exactly the same as before those 15 fixes, so they repaired known sentences without a measurable gain on new ones. Two of the three new misses were fixed as well. The biggest helps were a much wider list of verbs, taken from WordNet and the Brown Corpus, and a reader that finds several steps said in one breath. On the recordings of real people both apps scored the same as before: Number Lock 8 of 8, Told Me 2 of 4.

**Would a small language model do better? No.** Both that I tried were much worse, on the same 50 sealed sentences for each app. The rules' numbers are their first tries on the two sealed sets. The models got 12 examples and one plain instruction, without further tuning:

| | Download | Told Me | Number Lock | Time per answer here |
| --- | --- | --- | --- | --- |
| The rules in the apps (as they were then) | none | 41 of 50 | 43 of 50 | at once |
| Qwen3 0.6B | 618 MB | 13 of 50 | 19 of 50 | 3 to 4 s |
| Qwen3 1.7B | 1.7 GB | 21 of 50 | 20 of 50 | 6 to 9 s |

A large paid model was not tried: no real AI calls are allowed in the tests, and it may only run after a button press, while these apps listen all the time.

One practice key was judged more mildly after I saw it: "fold it and hang it up" may be one step or two. That was decided before the sealed sets were run.

## Drawn clips

36 of 36 pass, 103 of 103 checks. **Careful:** the last three failures were known while I improved the apps, so this shows they are fixed, not that new videos would all pass. Say Again now recognises a steady noise at the end of a sentence; the idea came from the clip with the train horn. Details: [TEST_REPORT.md](TEST_REPORT.md).
