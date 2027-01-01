# Test report

Two kinds of videos: **drawn** ones that I made, and **real** first-person recordings of real people. Tested in Chromium with the real speech model and the real object detector. No real AI was asked.

| | Before this round | Now |
| --- | --- | --- |
| **Drawn clips where everything passed** | 31 of 34 | **36 of 36** |
| Checks on drawn clips | 87 of 91 | 103 of 103 |
| **Checks on real recordings** | 50 of 68 | **62 of 68** |

The real recordings are the better guide. No answer key and no test was weakened to get a pass.

## Drawn clips: nothing fails any more

In the run before this one, three checks still failed. All were caused by misheard speech:

| Clip | What happened | What changed |
| --- | --- | --- |
| Catch-Up B | In a full bar, sentences made up from the babble were written down, so the app said "1 waiting" and not "Up to date". | New rules drop faint sentences that repeat or were guessed. |
| Say Again A | "leaves from the" (then a train horn) is heard as "leaves from then". That sounds complete, so the app asked the wrong question. Two checks. | The app notices a steady noise right after the words, and asks for the end. The words are still misheard. |

![Catch-Up B, before](emulator/test-videos/failures/run3-catch-up-b-check4.jpg)
![Say Again A, before](emulator/test-videos/failures/run3-say-again-a-check1.jpg)

**Careful:** these failures were known while the apps were improved. It shows they are fixed, not that every new video would pass.

**Last Seen A was drawn again.** Its key says the cup is last seen on the right. In the old video the cup left the view on the left, so the video contradicted its own key. The new video does what the key says. The key is unchanged. This one clip now passes because of the video, not because the app got better.

A complete run before this one used the small Quick model by mistake: my test browser had remembered that choice. It is not counted. It did show two real faults, both fixed: the Speech tab did not open when a test needed it, and the gym clips named an app that does not exist.

## Real recordings

44 runs on 19 short pieces: kitchens, rooms, a street, shops, a factory and conversations. The keys were written and locked before any app was run on them. The recordings are not in this repository.

| App | First run | Now |
| --- | --- | --- |
| Last Seen | 2 of 4 | 4 of 4 |
| Object labels | 8 of 10 | 9 of 10 |
| Shot Check | 10 of 12 | 11 of 12 |
| Still Saver | 2 of 2 | 2 of 2 |
| Too Loud? | 2 of 4 | 2 of 4 |
| Aim Assist | 2 of 3 | 3 of 3 |
| Bright Side | 3 of 3 | 3 of 3 |
| Link Light | 2 of 3 | 3 of 3 |
| Number Lock | 8 of 8 | 8 of 8 |
| Catch-Up | 2 of 3 | 2 of 3 |
| Question Catcher | 1 of 5 | 5 of 5 |
| Turn Lines | 6 of 7 | 6 of 7 |
| Told Me | 2 of 4 | 3 of 4 |

What was changed after the first run: Aim Assist no longer aims at your own arms, Link Light accepts a slow camera, Told Me ignores small talk such as "Ah, okay", and Question Catcher also shows the newest question. A second run in between, on a busy computer, gave 50 of 68, with three checks that could not be measured at all.

The run before this one gave 56 of 68. The extra pass is in Shot Check, which was not changed in between, so it is chance and not progress.

**Careful with this number.** The apps were fixed with these same recordings, so "now" is a little flattering. At least four passes are weaker than they look, because the key was easy. There is no real gym recording and no real café in it. In these conversations roughly a third of the words differ from what people wrote down by hand.

### Every failure

| Recording and app | Time | Expected | Seen |
| --- | --- | --- | --- |
| factory, Shot Check | 13.9–18 s | “RETAKE” | KEEP / Sharp and clear |
| dishes, Too Loud? | 5–38 s | “MOVE CLOSER” or “TOO LOUD”, never “GOOD” | GOOD / Captions should work |
| supermarket, Too Loud? | 5–28 s | “MOVE CLOSER” or “TOO LOUD”, never “GOOD” | GOOD / Captions should work |
| talk-books, Catch-Up | 19.7–30 s | “blue fish” | Then I saw them. / 1 waiting |
| talk-books, Turn Lines | 15.4–20 s | “fast-paced” or “fast paced” | …though, if you read like Around the World in 80 Days and 20,000 Leagues Under the Sea, same author, drastically different theme. / …super, like it's fun, fasci |
| talk-recipe, Told Me | 32.1–33.6 s | “olive oil” | All done / Hold to forget |

**Looked at once more, after a full new run (57) and one general fix each in Told Me (58) and Last Seen (59), then a better rule each in Shot Check and Last Seen (61), then Question Catcher (62).** Two checks sit on the border and change from run to run: the knife in "chopping" passed this time, the picture in "factory" did not.

- **Told Me, fixed:** it did not know "the way you do it is you …", and it took "yes or no" for a correction.
- **Last Seen, fixed:** it said "in view now" for 3 seconds after a thing had gone, even when newer pictures no longer showed it. Now it stops after a second and three pictures without it. Tested in `emulator/tests/last-seen-test.mjs`.
- **Last Seen, fixed again:** the mug in "drink" was first blamed on the detector. That was wrong: it says "cup" from about the first second on, but the app stayed on the first name, "bowl". Two names for one spot are now one thing, with the name it gets most. In ten recordings the lists shrank from 50 entries to 44.
- **Question Catcher, fixed:** "Yes or no, you know?" counted as a question. The answer key was blamed for this at first, wrongly.
- **Shot Check, new rule:** a picture is now compared with the sharpest one of the last 3 seconds, so a soft camera is not blamed. 91 pictures from 21 recordings were judged by eye by a helper who saw no scores; 14 more were too close to call and left out. Settings were chosen on half of the recordings. On the other half the old limit made 8 mistakes in 47, the new rule 2. The pictures come in series from the same recordings, so they are not 47 independent cases. Before the first pictures have arrived the old limit still counts.
- **Too Loud?, steadier, same limits:** near a limit a new answer must now hold for 2.5 seconds. On "dishes" the answer changes 3 times instead of 6. Its limits were not moved, and the two clips still count as failures.
- **Too Loud?, both answer keys are wrong:** real voices (945 words) were mixed with the sound of both places and transcribed. GOOD should mean fewer than 5 extra wrong words in 100. "dishes" gave 4.4, close to the limit. "supermarket" gave 61, but because somebody next to the microphone talks in another language in the first half and is written down instead. The part without that person gave 2.1; that part was chosen after seeing the first result. So GOOD is right for the noise of both places. What the app cannot do is warn of a second person talking close by. It assumes that speech is as loud as in a normal conversation nearby.
- **The rest:** misheard words, and keys that expected other words. In "talk-recipe" the app does show the olive oil, but in one step with the baking.

Some of these are not the app's fault. When I looked again, five of the first 18 failures came from a wrong key of mine, and two from a key that nobody can prove (how loud a room "is"). They still count as failures.

### Where the recordings come from

| Source | Licence |
| --- | --- |
| EgoCom | MIT |
| EgoLife (lmms-lab) | MIT |
| EgoWalk trajectories | MIT |
| CaryxAI everyday-activities-ego-raw | CC BY 4.0 |
| aryan56789gridai residential | CC BY 4.0 |
| Egocentric 10K subset (Voxel51) | Apache 2.0 |

## Every check on the drawn clips

All pictures are drawn and all voices come from a computer: **not proof of real life**. Second Look and Word for Word use AI answers written in advance.

### Turn Lines A: Two friends in a quiet cafe

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:04–0:07 | “booked the tickets” | I finally booked the tickets for the concert. | Pass |
| 0:07–0:10 | “how much were they” | I finally booked the tickets for the concert. / Great, how much were they? | Pass |
| 0:10–0:13 | “thirty euros” or “30 euros” or “€30” | Great, how much were they? / Only 30 euros each. | Pass |
| 0:15–0:19 | “Me: I would love” | Great, how much were they? / Only 30 euros each. / Me: I would love to come with you. | Pass |

### Turn Lines B: Four people talk fast and interrupt each other

Hard because of: fast speech, interruptions, a noisy projector.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:05–0:08 | “called twice” | So the delivery is late again, and the customer called twice this morning. | Pass |
| 0:07–0:10 | “call them back” | So the delivery is late again, and the customer called twice this morning. / Memham, did anyone call them back? | Pass |
| 0:08–0:11 | “waiting for the new date” | Not yet. / I was waiting for the new date. | Pass |
| 0:10–0:14 | “tell them friday” | I was waiting for the new date. / Tell them Friday, that is safe. | Pass |

### Catch-Up A: Grandmother tells a story, slowly

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:04–0:07 | “near the sea” and “up to date” | When I was young, we lived near the sea. / Up to date | Pass |
| 0:09–0:12 | “small boat” and “up to date” | Every morning, my father went out in a small boat. / Up to date | Pass |
| 0:13–0:17 | “fish and a story” and “up to date” | He always came back with fish and a story. / Up to date | Pass |

### Catch-Up B: A flood of short sentences in a full bar

Hard because of: very fast speech, crowd and music.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:03–0:08 | “believe what happened” | You will not believe what happened today. / Up to date | Pass |
| 0:05–0:09 | “waiting” | You will not believe what happened today. / 1 waiting | Pass |
| 0:05–0:17 | “driver called my name” | Lost my keys on the bus, and the driver called my name. / Up to date | Pass |
| 0:07–0:19 | “bought him a coffee” and “up to date” | but I bought him a coffee. / Up to date | Pass |

### Link Light A: A normal walk down the street

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:04–0:23 | “LIVE”, never “STOPPED” | LIVE / 0 stops | Pass |
| 0:18–0:23 | “0 stops” | LIVE / 0 stops | Pass |

### Link Light B: The camera freezes in a dim underpass

Hard because of: dim, almost still picture, then frozen for 9 seconds.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:04–0:12 | “LIVE”, never “STOPPED” | LIVE / 0 stops | Pass |
| 0:15–0:20 | “STOPPED” and “picture” | STOPPED / Picture 4 s ago / 1 stop | Pass |
| 0:21–0:26 | “LIVE” and “1 stop” | LIVE / 1 stop | Pass |

### Second Look A: A red mug, seen from two sides

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:06–0:11 | “red mug” and “press again” | red mug / Move a little, press again | Pass |
| 0:15–0:21 | “SAME” | SAME / 1: red mug / 2: a red mug | Pass |

### Second Look B: A can behind other cans, with glare

Hard because of: clutter and glare; the two answers do not agree.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:07–0:12 | “number 12” and “press again” | blue can, number 12 / Move a little, press again | Pass |
| 0:17–0:23 | “DIFFERENT” and “number 12” and “number 72” | DIFFERENT / 1: blue can, number 12 / 2: blue can, number 72 | Pass |

### Too Loud? A: A quiet library

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:07–0:21 | “GOOD”, never “TOO LOUD” or “MOVE CLOSER” | GOOD / Captions should work | Pass |

### Too Loud? B: From a loud bar to a calmer corner

Hard because of: loud crowd and music, the level changes on the way.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:06–0:14 | “TOO LOUD” | TOO LOUD / Try another spot | Pass |
| 0:24–0:35 | “MOVE CLOSER” and “quietest so far” | MOVE CLOSER / Sit near the speaker / Quietest so far | Pass |
| 0:26–0:35 | “MOVE CLOSER”, never “TOO LOUD” | MOVE CLOSER / Sit near the speaker / Quietest so far | Pass |

### Bright Side A: A bright window beside a dark bookcase

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:04–0:08 | “old bridge” | Turn right at the old bridge. | Pass |
| 0:08–0:12 | text on the left side | text mostly at: left | Pass |
| 0:18–0:25 | text on the right side | text mostly at: right | Pass |

### Bright Side B: Low sun on snow, then a dark porch

Hard because of: everything is bright, glare, wind.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:05–0:09 | “blue gate” | Meet me at the Blue Gate. | Pass |
| 0:09–0:13 | text in the middle | text mostly at: middle | Pass |
| 0:21–0:29 | text on the left side | text mostly at: left | Pass |

### Shot Check A: A calm look at a painting

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:08–0:12 | “KEEP” and “sharp and clear” | KEEP / Sharp and clear | Pass |
| 0:15–0:20 | “1 good of 1” | 1 good of 1 taken | Pass |

### Shot Check B: Head turning, a dark room, a bright window

Hard because of: motion blur, darkness and glare, one after the other.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:05–0:09 | “RETAKE” and “blurred” | RETAKE / Blurred / Hold your head still | Pass |
| 0:14–0:18 | “RETAKE” and “too dark” | RETAKE / Too dark / Find more light | Pass |
| 0:22–0:26 | “RETAKE” and “too bright” | RETAKE / Too bright / Turn from the light | Pass |
| 0:29–0:33 | “KEEP” and “sharp and clear” | KEEP / Sharp and clear | Pass |

### Ask First A: A friend in the park says yes

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:04–0:07 | “ASKING” | ASKING / Press if they nod / 0 photos | Pass |
| 0:06–0:18 | “photo in 1” | Photo in 1 / Double: cancel / 0 photos | Pass |
| 0:08–0:22 | “1 photo” | PHOTO TAKEN / No = delete it / 1 photo | Pass |

### Ask First B: A guest at a loud party says no

Hard because of: music, crowd, moving lights.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:05–0:07 | “ASKING” | ASKING / Press if they nod / 0 photos | Pass |
| 0:07–0:10 | “they said no” | CAMERA OFF / They said no / 0 photos | Pass |
| 0:08–0:25 | “0 photos”, never “1 photo” | CAMERA OFF / They said no / 0 photos | Pass |

### Still Saver A: Reading at a desk

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:20–0:27 | a number from 80 to 100 | Skipped / 100% / 269 of 270 pictures / Normal | Pass |

### Still Saver B: Walking through a busy street, looking around

Hard because of: everything moves all the time.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:20–0:27 | a number from 0 to 50 | Skipped / 4% / 12 of 270 pictures / Normal | Pass |

### Word for Word A: A clear note on a door

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:07–0:14 | “Back at 2:30” and “ring the bell” and “0 words unclear” | Back at 2:30. Please ring the bell and wait. / Page 1/1 / 0 words unclear | Pass |

### Word for Word B: A menu board with glare and a hidden corner

Hard because of: glare, a tilted view, words covered by a plant.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:08–0:15 | “soup of the day [?]” and “2 words unclear” | Soup of the day [?] with fresh bread 6.50. Kitchen closes at / Page 1/2 / 2 words unclear | Pass |
| 0:17–0:25 | “pay at the bar” and “page 2/2” | [?]. Please order and pay at the bar. / Page 2/2 / 2 words unclear | Pass |

### Question Catcher A: A friend offers soup

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:03–0:05 | “no open question” and “pot of soup” | No open question / I made a big pot of soup. | Pass |
| 0:06–0:09 | “would you like some” | Would you like some? / I made a big pot of soup. | Pass |
| 0:09–0:11 | “would you like some” and “bread is still warm” | Would you like some? / The bread is still warm. | Pass |
| 0:12–0:13 | “no open question” | No open question / The bread is still warm. | Pass |
| 0:14–0:18 | “pass me the salt” | Can you pass me the salt? / The bread is still warm. | Pass |

### Question Catcher B: Two questions in a noisy party talk

Hard because of: fast speech, crowd, music, a sentence that only sounds like a question.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:06–0:08 | “work at the hospital” | Do you still work at the hospital? / Sorry, it is so loud, Uncle. | Pass |
| 0:09–0:12 | “work at the hospital” and “+1 more” | Do you still work at the hospital? / What time are you leaving? / +1 more / My sister started there last week. | Pass |
| 0:11–0:15 | “+1 more” and “very kind”, never “+2 more” | Do you still work at the hospital? / What time are you leaving? / +1 more / What he said to me was very kind. | Pass |
| 0:15–0:20 | “what time are you leaving” | What time are you leaving? / What he said to me was very kind. | Pass |

### Say Again A: A train horn hides the end of a sentence

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:05–0:11 | “leaves from the” and “what came after that” | Heard: Your train to York leaves from then / I heard "leaves from then". What came after that? / Press to say it | Pass |
| 0:11–0:17 | says aloud “what came after that” | I heard "leaves from then". What came after that? | Pass |

### Say Again B: A drill hides the start of a sentence

Hard because of: traffic and a drill.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:07–0:11 | “the big station” and “what came before that” | Heard: And then you have to change at the big station / I heard "the big station". What came before that? / Press to say it | Pass |
| 0:14–0:18 | “did you say” and “closes at six” or “closes at 6” | Heard: The museum closes at 6 / Did you say: The museum closes at 6? / Press to say it | Pass |

### Number Lock A: A clear announcement at the station

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:06–0:10 | “9:40” or “9.40” or “nine forty” or “940” and “platform 7” or “platform seven” | 940 / Platform 7 / from Platform 7. | Pass |
| 0:09–0:14 | “9:40” or “9.40” or “nine forty” or “940” and “platform 7” or “platform seven” and “tickets ready” | 940 / Platform 7 / your tickets ready. | Pass |

### Number Lock B: A phone number and a price in traffic

Hard because of: fast speech, traffic, a long number, a correction.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:06–0:10 | “077 912 456” or “077912456” or “077-912-456” or “0 7 7 9 1 2 4 5 6” or “zero seven seven nine one two four five six” | 077-912-456 / me on 077-912-456. | Pass |
| 0:12–0:16 | “25 pounds” or “£25” or “twenty five pounds” | 25 pounds / 077-912-456 / sorry, 25 pounds. | Pass |
| 0:16–0:21 | “room 214” or “room two hundred and fourteen” | room 214 / 25 pounds / 077-912-456 / We are in room 214. | Pass |

### Aim Assist A: One cup on an empty table

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:05–0:10 | “LEFT” and “cup” | LEFT / cup | Pass |
| 0:17–0:25 | “HOLD STILL” and “cup” | HOLD STILL / cup | Pass |

### Aim Assist B: A laptop on a messy desk in the evening

Hard because of: clutter, dim light, a moving head.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:05–0:11 | “RIGHT” and “laptop” | RIGHT / laptop | Pass |
| 0:20–0:29 | “HOLD STILL” and “laptop” | HOLD STILL / laptop | Pass |

### Last Seen A: A laptop and a cup, then a look away

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:04–0:10 | “in view now” and “laptop” or “cup” | laptop / in view now / on the left / 1 of 3 | Pass |
| 0:15–0:29 | “laptop” and “on the left” and “s ago” | laptop / 4 s ago / on the left / 1 of 4 | Pass |
| 0:15–0:29 | “cup” and “on the right” and “s ago” | cup / 10 s ago / on the right / 3 of 4 | Pass |

### Last Seen B: A bottle in a cluttered room, seen for a moment

Hard because of: clutter, dim light, a quick look.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:06–0:14 | “bottle” or “book” or “potted plant” or “chair” or “couch” or “laptop” or “vase” | couch / in view now / on the right / 1 of 4 | Pass |
| 0:15–0:33 | “bottle” and “on the left” and “s ago” | bottle / 13 s ago / on the left / 5 of 5 | Pass |

### Told Me A: Clear directions from a passer-by

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:04–0:07 | “go straight down this street” and “step 1 of 1” | Step 1 of 1 / Go straight down this street | Pass |
| 0:07–0:10 | “go straight” and “step 1 of 3” | Step 1 of 3 / Go straight down this street | Pass |
| 0:14–0:17 | “turn left at the bakery” and “step 2 of” | Step 2 of 4 / Turn left at the bakery | Pass |
| 0:18–0:22 | “cross the bridge” and “step 3 of” | Step 3 of 4 / Cross the bridge | Pass |

### Told Me B: Fast directions with a shopping list, in traffic

Hard because of: fast speech, traffic, several steps in one breath, a list.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:05–0:09 | “second left” and “step 1 of 3”, never “go past the school” | Step 1 of 3 / Take the second left | Pass |
| 0:13–0:16 | “go past the school” and “step 2 of 4” | Step 2 of 4 / Go past the school | Pass |
| 0:17–0:20 | “turn right at the roundabout” and “step 3 of 4” | Step 3 of 4 / Turn right at the roundabout | Pass |
| 0:21–0:25 | “salt, pepper and oil” and “step 4 of 4” | Step 4 of 4 / Buy salt, pepper, and oil on the way | Pass |

### Say It Right A: A recipe, read slowly

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:04–0:08 | “three quarters of a cup” | Add three quarters of a cup of milk. / Add three quarters of a cup of milk. | Pass |
| 0:04–0:10 | says aloud “three quarters of a cup” | Add three quarters of a cup of milk. | Pass |
| 0:11–0:16 | “180 degrees” or “one hundred and eighty degrees” or “one hundred eighty degrees” | Bake it at 180 degrees. / Bake it at 180 degrees. | Pass |

### Say It Right B: Amounts in a busy kitchen

Hard because of: fast speech, a fan, sizzling, several amounts in one sentence.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:06–0:11 | “one and a half teaspoons” and “two to three cloves” or “2 to 3 cloves” | Use one and a half teaspoons of salt and two to three cloves of garlic. / Use one and a half teaspoons of salt and two to three cloves of garlic. | Pass |
| 0:13–0:18 | “500 milliliters” or “500 millilitres” or “five hundred milliliters” or “five hundred millilitres” | and add 500 milliliters of water. / and add 500 milliliters of water. | Pass |

### Glasses Gym A: A quiet gym, first sets of squats

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:02–0:06 | “Squat” and “Set 1/3” and “8 reps” and “GO” | Squat / Set 1/3 / 8 reps / GO | Pass |
| 0:07–0:14 | “Next: set 2/3” and “1:2”, never “Set 1/3” | Squat / Next: set 2/3 / 8 reps / 1:29 | Pass |
| 0:13–0:14 | “1:23” or “1:22” or “1:24” | Squat / Next: set 2/3 / 8 reps / 1:24 | Pass |
| 0:15–0:21 | “Set 2/3” and “GO” | Squat / Set 2/3 / 8 reps / GO | Pass |
| 0:22–0:29 | “Bench press” and “Set 1/3” and “10 reps”, never “Squat” | Bench press / Set 1/3 / 10 reps / GO | Pass |

### Glasses Gym B: A busy gym, wrong presses and corrections

Hard because of: loud music, people, a moving head, presses by mistake that must be undone.

| Time | Expected | Seen | Result |
| --- | --- | --- | --- |
| 0:05–0:07 | “Next: set 2/3” and “1:2” | Squat / Next: set 2/3 / 8 reps / 1:29 | Pass |
| 0:08–0:10 | “Set 2/3” and “GO” | Squat / Set 2/3 / 8 reps / GO | Pass |
| 0:11–0:14 | “Next: set 2/3” and “1:2”, never “GO” | Squat / Next: set 2/3 / 8 reps / 1:27 | Pass |
| 0:15–0:18 | “Bench press” | Bench press / Set 1/3 / 10 reps / GO | Pass |
| 0:19–0:22 | “Squat” and “Next: set 2/3” | Squat / Next: set 2/3 / 8 reps / 1:23 | Pass |
| 0:26–0:28 | “Row” and “Set 1/3” and “12 reps” | Row / Set 1/3 / 12 reps / GO | Pass |
| 0:29–0:33 | “DONE” and “1/9 sets” | DONE! / 1/9 sets / 0:29 / Press: again | Pass |

---

# First round (34 clips, before the improvements)

17 apps, 34 clips, 91 checks. Tested in Chromium with the real speech model and the real object detector. No real AI was asked.

| | First run | After fixing real bugs once |
| --- | --- | --- |
| **Clips where everything passed** | **29 of 34** | **31 of 34** |
| Checks passed | 84 of 91 | 87 of 91 |
| Easy clips (A) | 15 of 17 | 15 of 17 |
| Hard clips (B) | 14 of 17 | 16 of 17 |

**All of this is not proof of real life.** The pictures are drawn and the voices come from a computer. Both are cleaner than reality. The scores show that the apps do what they should when the input is good enough, not that they work in your kitchen.

The answer keys were saved in the repository before any app was run on the finished clips (one early test of Turn Lines B came after its key too). No key and no test was changed to get a pass.

## What failed

| Clip | First run | Second run | Caused by | What happened |
| --- | --- | --- | --- | --- |
| Link Light B | Fail | Pass | App, fixed | It waited for two *exactly* equal pictures. A frozen compressed video still changes a tiny bit. Now tiny changes do not count as live. |
| Shot Check B | Fail | Pass | App, fixed | A blurred picture was called sharp. The limit was set too high. The new one was chosen on 36 real photos, not on this clip. It makes 4 mistakes where the old one made 7. |
| Catch-Up B | Fail | Fail | Speech recognition | In the full bar it also wrote down strangers in the background, so the app never got "up to date". Endless repeats are now removed, which helped, but not enough. |
| Say Again A | Fail | Fail | Speech recognition | "leaves from the" (then a train horn) was heard as "leaves from then." That sounds complete, so the app asked "Did you say…?" instead of "What came after that?". |
| Last Seen A | Fail | Fail | Answer key | The key says the cup is "on the right". But as the head turned, the cup left the view on the left, and the app said so. The app is right. The key stays as it was, so this counts as a failure. |

### Pictures of the failures

| | |
| --- | --- |
| Link Light B, first run: says LIVE on a frozen picture | ![Link Light](emulator/test-videos/failures/run1-link-light-b-check2.jpg) |
| Shot Check B, first run: says KEEP on a blurred picture | ![Shot Check](emulator/test-videos/failures/run1-shot-check-b-check1.jpg) |
| Catch-Up B, second run | ![Catch-Up](emulator/test-videos/failures/run2-catch-up-b-check4.jpg) |
| Say Again A, second run | ![Say Again](emulator/test-videos/failures/run2-say-again-a-check1.jpg) |
| Last Seen A, second run | ![Last Seen](emulator/test-videos/failures/run2-last-seen-a-check3.jpg) |

A picture is taken when the time for a check is over, so the display can already show the next thing.

### A fix that was tried and rejected

Leaving out quiet, uncertain voices would have removed the strangers in the bar. On real recordings it also removed real speech: mistakes in long recordings rose from 11.9% to between 13% and 39%. So it was not used.

## How much each result is worth

- **Second Look, Word for Word:** the AI answers were written in advance. This tests the app, not whether an AI can read the can or the menu.
- **Aim Assist, Last Seen:** the detector found *drawn* cups, laptops and a bottle. Real ones look different.
- **All apps with speech:** computer voices speak more clearly than people. Mistakes on real recordings are in [SPEECH.md](SPEECH.md).
- **Too Loud:** the loudness of a video says little about real loudness.

## Every check

Text between slashes is on different parts of the display.

### Turn Lines A: Two friends in a quiet cafe

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:04–0:07 | “booked the tickets” | I finally booked the tickets for the concert. | same | Pass → Pass |
| 0:07–0:10 | “how much were they” | I finally booked the tickets for the concert. / Great, how much were they? | same | Pass → Pass |
| 0:10–0:13 | “thirty euros” or “30 euros” or “€30” | Great, how much were they? / Only 30 euros each. | same | Pass → Pass |
| 0:15–0:19 | “Me: I would love” | Great, how much were they? / Only 30 euros each. / Me: I would love to come with you. | same | Pass → Pass |

### Turn Lines B: Four people talk fast and interrupt each other

Hard because of: fast speech, interruptions, a noisy projector.

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:05–0:08 | “called twice” | So the delivery is late again, and the customer called twice this morning. | same | Pass → Pass |
| 0:07–0:10 | “call them back” | So the delivery is late again, and the customer called twice this morning. / Memham, did anyone call them back? | same | Pass → Pass |
| 0:08–0:11 | “waiting for the new date” | Not yet. / I was waiting for the new date. | same | Pass → Pass |
| 0:10–0:14 | “tell them friday” | I was waiting for the new date. / Tell them Friday, that is safe. | same | Pass → Pass |

### Catch-Up A: Grandmother tells a story, slowly

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:04–0:07 | “near the sea” and “up to date” | When I was young, we lived near the sea. / Up to date | same | Pass → Pass |
| 0:09–0:12 | “small boat” and “up to date” | Every morning, my father went out in a small boat. / Up to date | same | Pass → Pass |
| 0:13–0:17 | “fish and a story” and “up to date” | He always came back with fish and a story. / Up to date | same | Pass → Pass |

### Catch-Up B: A flood of short sentences in a full bar

Hard because of: very fast speech, crowd and music.

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:03–0:08 | “believe what happened” | You will not believe what happened today. / Up to date | same | Pass → Pass |
| 0:05–0:09 | “waiting” | You will not believe what happened today. / 1 waiting | same | Pass → Pass |
| 0:05–0:17 | “driver called my name” | Lost my keys on the bus, and the driver called my name. / Up to date | same | Pass → Pass |
| 0:07–0:19 | “bought him a coffee” and “up to date” | Lost my keys on the bus, and the driver called my name. / Up to date | but I bought him a coffee. / 1 waiting | Fail → Fail |

### Link Light A: A normal walk down the street

Not proof of real life: drawn picture.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:04–0:23 | “LIVE”, never “STOPPED” | LIVE / 0 stops | same | Pass → Pass |
| 0:18–0:23 | “0 stops” | LIVE / 0 stops | same | Pass → Pass |

### Link Light B: The camera freezes in a dim underpass

Hard because of: dim, almost still picture, then frozen for 9 seconds.

Not proof of real life: drawn picture.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:04–0:12 | “LIVE”, never “STOPPED” | LIVE / 0 stops | same | Pass → Pass |
| 0:15–0:20 | “STOPPED” and “picture” | LIVE / 0 stops | STOPPED / Picture 4 s ago / 1 stop | Fail → Pass |
| 0:21–0:26 | “LIVE” and “1 stop” | LIVE / 0 stops | LIVE / 1 stop | Fail → Pass |

### Second Look A: A red mug, seen from two sides

Not proof of real life: drawn picture, pretend AI.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:06–0:11 | “red mug” and “press again” | red mug / Move a little, press again | same | Pass → Pass |
| 0:15–0:21 | “SAME” | SAME / 1: red mug / 2: a red mug | same | Pass → Pass |

### Second Look B: A can behind other cans, with glare

Hard because of: clutter and glare; the two answers do not agree.

Not proof of real life: drawn picture, pretend AI.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:07–0:12 | “number 12” and “press again” | blue can, number 12 / Move a little, press again | same | Pass → Pass |
| 0:17–0:23 | “DIFFERENT” and “number 12” and “number 72” | DIFFERENT / 1: blue can, number 12 / 2: blue can, number 72 | same | Pass → Pass |

### Too Loud? A: A quiet library

Not proof of real life: drawn picture.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:07–0:21 | “GOOD”, never “TOO LOUD” or “MOVE CLOSER” | GOOD / Captions should work | same | Pass → Pass |

### Too Loud? B: From a loud bar to a calmer corner

Hard because of: loud crowd and music, the level changes on the way.

Not proof of real life: drawn picture.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:06–0:14 | “TOO LOUD” | TOO LOUD / Try another spot | same | Pass → Pass |
| 0:24–0:35 | “MOVE CLOSER” and “quietest so far” | MOVE CLOSER / Sit near the speaker / Quietest so far | same | Pass → Pass |
| 0:26–0:35 | “MOVE CLOSER”, never “TOO LOUD” | MOVE CLOSER / Sit near the speaker / Quietest so far | same | Pass → Pass |

### Bright Side A: A bright window beside a dark bookcase

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:04–0:08 | “old bridge” | Turn right at the old bridge. | same | Pass → Pass |
| 0:08–0:12 | text on the left side | text mostly at: left | same | Pass → Pass |
| 0:18–0:25 | text on the right side | text mostly at: right | same | Pass → Pass |

### Bright Side B: Low sun on snow, then a dark porch

Hard because of: everything is bright, glare, wind.

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:05–0:09 | “blue gate” | Meet me at the Blue Gate. | same | Pass → Pass |
| 0:09–0:13 | text in the middle | text mostly at: middle | same | Pass → Pass |
| 0:21–0:29 | text on the left side | text mostly at: left | same | Pass → Pass |

### Shot Check A: A calm look at a painting

Not proof of real life: drawn picture.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:08–0:12 | “KEEP” and “sharp and clear” | KEEP / Sharp and clear | same | Pass → Pass |
| 0:15–0:20 | “1 good of 1” | 1 good of 1 taken | same | Pass → Pass |

### Shot Check B: Head turning, a dark room, a bright window

Hard because of: motion blur, darkness and glare, one after the other.

Not proof of real life: drawn picture.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:05–0:09 | “RETAKE” and “blurred” | KEEP / Sharp and clear | RETAKE / Blurred / Hold your head still | Fail → Pass |
| 0:14–0:18 | “RETAKE” and “too dark” | RETAKE / Too dark / Find more light | same | Pass → Pass |
| 0:22–0:26 | “RETAKE” and “too bright” | RETAKE / Too bright / Turn from the light | same | Pass → Pass |
| 0:29–0:33 | “KEEP” and “sharp and clear” | KEEP / Sharp and clear | same | Pass → Pass |

### Ask First A: A friend in the park says yes

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:04–0:07 | “ASKING” | ASKING / Press to cancel / 0 photos | same | Pass → Pass |
| 0:06–0:18 | “photo in 1” | Photo in 1 / Press to cancel / 0 photos | same | Pass → Pass |
| 0:08–0:22 | “1 photo” | CAMERA OFF / Photo taken / 1 photo | same | Pass → Pass |

### Ask First B: A guest at a loud party says no

Hard because of: music, crowd, moving lights.

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:05–0:07 | “ASKING” | ASKING / Press to cancel / 0 photos | same | Pass → Pass |
| 0:07–0:10 | “they said no” | CAMERA OFF / They said no / 0 photos | same | Pass → Pass |
| 0:08–0:25 | “0 photos”, never “1 photo” | CAMERA OFF / They said no / 0 photos | same | Pass → Pass |

### Still Saver A: Reading at a desk

Not proof of real life: drawn picture.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:20–0:27 | a number from 80 to 100 | Skipped / 100% / 269 of 270 pictures / Normal | same | Pass → Pass |

### Still Saver B: Walking through a busy street, looking around

Hard because of: everything moves all the time.

Not proof of real life: drawn picture.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:20–0:27 | a number from 0 to 50 | Skipped / 4% / 10 of 270 pictures / Normal | Skipped / 5% / 13 of 270 pictures / Normal | Pass → Pass |

### Word for Word A: A clear note on a door

Not proof of real life: drawn picture, pretend AI.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:07–0:14 | “Back at 2:30” and “ring the bell” and “0 words unclear” | Back at 2:30. Please ring the bell and wait. / Page 1/1 / 0 words unclear | same | Pass → Pass |

### Word for Word B: A menu board with glare and a hidden corner

Hard because of: glare, a tilted view, words covered by a plant.

Not proof of real life: drawn picture, pretend AI.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:08–0:15 | “soup of the day [?]” and “2 words unclear” | Soup of the day [?] with fresh bread 6.50. Kitchen closes at / Page 1/2 / 2 words unclear | same | Pass → Pass |
| 0:17–0:25 | “pay at the bar” and “page 2/2” | [?]. Please order and pay at the bar. / Page 2/2 / 2 words unclear | same | Pass → Pass |

### Question Catcher A: A friend offers soup

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:03–0:05 | “no open question” and “pot of soup” | No open question / I made a big pot of soup. | same | Pass → Pass |
| 0:06–0:09 | “would you like some” | Would you like some? / I made a big pot of soup. | same | Pass → Pass |
| 0:09–0:11 | “would you like some” and “bread is still warm” | Would you like some? / The bread is still warm. | same | Pass → Pass |
| 0:12–0:13 | “no open question” | No open question / The bread is still warm. | same | Pass → Pass |
| 0:14–0:18 | “pass me the salt” | Can you pass me the salt? / The bread is still warm. | same | Pass → Pass |

### Question Catcher B: Two questions in a noisy party talk

Hard because of: fast speech, crowd, music, a sentence that only sounds like a question.

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:06–0:08 | “work at the hospital” | Do you still work at the hospital? / Sorry, it is so loud, Uncle. | same | Pass → Pass |
| 0:09–0:12 | “work at the hospital” and “+1 more” | Do you still work at the hospital? / +1 more / My sister started there last week. | same | Pass → Pass |
| 0:11–0:15 | “+1 more” and “very kind”, never “+2 more” | Do you still work at the hospital? / +1 more / What he said to me was very kind. | same | Pass → Pass |
| 0:15–0:20 | “what time are you leaving” | What time are you leaving? / What he said to me was very kind. | same | Pass → Pass |

### Say Again A: A train horn hides the end of a sentence

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:05–0:11 | “leaves from the” and “what came after that” | Heard: Your train to York leaves from then / Did you say: Your train to York leaves from then? / Press to say it | same | Fail → Fail |
| 0:11–0:17 | says aloud “what came after that” | Did you say: Your train to York leaves from then? | same | Fail → Fail |

### Say Again B: A drill hides the start of a sentence

Hard because of: traffic and a drill.

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:07–0:11 | “the big station” and “what came before that” | Heard: And then you have to change at the big station / I heard "the big station". What came before that? / Press to say it | same | Pass → Pass |
| 0:14–0:18 | “did you say” and “closes at six” or “closes at 6” | Heard: The museum closes at 6 / Did you say: The museum closes at 6? / Press to say it | same | Pass → Pass |

### Number Lock A: A clear announcement at the station

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:06–0:10 | “9:40” or “9.40” or “nine forty” or “940” and “platform 7” or “platform seven” | 940 / Platform 7 / The 940 train to Bristol leaves from Platform 7. | same | Pass → Pass |
| 0:09–0:14 | “9:40” or “9.40” or “nine forty” or “940” and “platform 7” or “platform seven” and “tickets ready” | 940 / Platform 7 / Please have your tickets ready. | same | Pass → Pass |

### Number Lock B: A phone number and a price in traffic

Hard because of: fast speech, traffic, a long number, a correction.

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:06–0:10 | “077 912 456” or “077912456” or “077-912-456” or “0 7 7 9 1 2 4 5 6” or “zero seven seven nine one two four five six” | 077-912-456 / Call me on 077-912-456. | same | Pass → Pass |
| 0:12–0:16 | “25 pounds” or “£25” or “twenty five pounds” | 25 pounds / Costs 23 pounds / 077-912-456 / No, sorry, 25 pounds. | same | Pass → Pass |
| 0:16–0:21 | “room 214” or “room two hundred and fourteen” | room 214 / 25 pounds / Costs 23 pounds / 1 of 4 / We are in room 214. | same | Pass → Pass |

### Aim Assist A: One cup on an empty table

Not proof of real life: drawn picture, drawn objects.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:05–0:10 | “LEFT” and “cup” | LEFT / cup | same | Pass → Pass |
| 0:17–0:25 | “HOLD STILL” and “cup” | HOLD STILL / cup | same | Pass → Pass |

### Aim Assist B: A laptop on a messy desk in the evening

Hard because of: clutter, dim light, a moving head.

Not proof of real life: drawn picture, drawn objects.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:05–0:11 | “RIGHT” and “laptop” | RIGHT / laptop | same | Pass → Pass |
| 0:20–0:29 | “HOLD STILL” and “laptop” | HOLD STILL / laptop | same | Pass → Pass |

### Last Seen A: A laptop and a cup, then a look away

Not proof of real life: drawn picture, drawn objects.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:04–0:10 | “in view now” and “laptop” or “cup” | laptop / in view now / on the left / 1 of 3 | same | Pass → Pass |
| 0:15–0:29 | “laptop” and “on the left” and “s ago” | laptop / 4 s ago / on the left / 1 of 4 | same | Pass → Pass |
| 0:15–0:29 | “cup” and “on the right” and “s ago” | cup / 9 s ago / on the left / 3 of 4 | same | Fail → Fail |

### Last Seen B: A bottle in a cluttered room, seen for a moment

Hard because of: clutter, dim light, a quick look.

Not proof of real life: drawn picture, drawn objects.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:06–0:14 | “bottle” or “book” or “potted plant” or “chair” or “couch” or “laptop” or “vase” | couch / in view now / on the right / 1 of 4 | couch / in view now / on the right / 1 of 3 | Pass → Pass |
| 0:15–0:33 | “bottle” and “on the left” and “s ago” | bottle / 13 s ago / on the left / 5 of 5 | same | Pass → Pass |

### Told Me A: Clear directions from a passer-by

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:04–0:07 | “go straight down this street” and “step 1 of 1” | Step 1 of 1 / Go straight down this street | same | Pass → Pass |
| 0:07–0:10 | “go straight” and “step 1 of 3” | Step 1 of 3 / Go straight down this street | same | Pass → Pass |
| 0:14–0:17 | “turn left at the bakery” and “step 2 of” | Step 2 of 4 / Turn left at the bakery | same | Pass → Pass |
| 0:18–0:22 | “cross the bridge” and “step 3 of” | Step 3 of 4 / Cross the bridge | same | Pass → Pass |

### Told Me B: Fast directions with a shopping list, in traffic

Hard because of: fast speech, traffic, several steps in one breath, a list.

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:05–0:09 | “second left” and “step 1 of 3”, never “go past the school” | Step 1 of 3 / Take the second left | same | Pass → Pass |
| 0:13–0:16 | “go past the school” and “step 2 of 4” | Step 2 of 4 / Go past the school | same | Pass → Pass |
| 0:17–0:20 | “turn right at the roundabout” and “step 3 of 4” | Step 3 of 4 / Turn right at the roundabout | same | Pass → Pass |
| 0:21–0:25 | “salt, pepper and oil” and “step 4 of 4” | Step 4 of 4 / Buy salt, pepper, and oil on the way | same | Pass → Pass |

### Say It Right A: A recipe, read slowly

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:04–0:08 | “three quarters of a cup” | Add three quarters of a cup of milk. / Add three quarters of a cup of milk. | same | Pass → Pass |
| 0:04–0:10 | says aloud “three quarters of a cup” | Add three quarters of a cup of milk. | same | Pass → Pass |
| 0:11–0:16 | “180 degrees” or “one hundred and eighty degrees” or “one hundred eighty degrees” | Bake it at 180 degrees. / Bake it at 180 degrees. | same | Pass → Pass |

### Say It Right B: Amounts in a busy kitchen

Hard because of: fast speech, a fan, sizzling, several amounts in one sentence.

Not proof of real life: drawn picture, computer voice.

| Time | Expected | First run | Second run | Result 1 → 2 |
| --- | --- | --- | --- | --- |
| 0:06–0:11 | “one and a half teaspoons” and “two to three cloves” or “2 to 3 cloves” | Use one and a half teaspoons of salt and two to three cloves of garlic. / Use one and a half teaspoons of salt and two to three cloves of garlic. | same | Pass → Pass |
| 0:13–0:18 | “500 milliliters” or “500 millilitres” or “five hundred milliliters” or “five hundred millilitres” | and add 500 milliliters of water. / and add 500 milliliters of water. | same | Pass → Pass |
