# Night plan

Problems and links come from `RESEARCH.md`. A box is ticked only after a test passed in this session.

## Phase 1 and 2
- [x] RESEARCH.md
- [x] NIGHT_PLAN.md: 40 ideas, 20 chosen

## Phase 3: emulator
- [x] E1. Paste app code and run it at once, in the protected thread
- [x] E2. Record and replay button presses; show the possible AI questions first
- [x] E3. Simulated speech: text box and `speech.onText(fn)`
- [x] E4. "Realistic Halo" switch
- [x] E5. Claude Haiku 5.5 as the default AI model
- [x] E6. The app list shows which complaint each app solves
- [x] E7. Full browser suite passes after Phase 3

## Phase 4: the 20 apps, best first

"Speech box" means you type what people say, because the emulator cannot understand real speech. Only the two apps marked **AI** cost money. Nothing here is claimed to be the first of its kind.

- [x] **1. Turn Lines** (`turn-lines`)
  - Complaint: everybody's words, including your own, run into one paragraph. [Hearing Tracker](https://forum.hearingtracker.com/t/captify-pro-live-caption-glasses/106368)
  - Solves it: every turn gets its own block, and one press marks a line as yours so it shrinks away.
  - You see: the newest turn large, older ones smaller. Buttons: press = that was me, double = undo, hold = clear.
  - Video: people talking at a table. Test: two lines are separate; after a press the newest is no longer shown as someone else's.
- [x] **2. Catch-Up** (`catch-up`)
  - Complaint: captions stall, then all arrive at once. [Hearing Tracker](https://forum.hearingtracker.com/t/captify-pro-live-caption-glasses/106368)
  - Solves it: holds the rush and shows one line at a time at reading speed, with how many wait.
  - You see: one line and "3 waiting". Buttons: press = next now, double = back one, hold = jump to the newest.
  - Video: any conversation. Test: four lines at once show the first with 3 waiting; all four appear in order.
- [x] **3. Link Light** (`link-light`)
  - Complaint: glasses fail without saying so. [9to5Google](https://9to5google.com/2024/05/31/brilliant-labs-frame-hands-on/), [AppleVis](https://www.applevis.com/forum/assistive-technology/meta-smart-glasses-hits-misses)
  - Solves it: watches whether new pictures and sound really arrive, and says so when they stop.
  - You see: LIVE, or STOPPED with seconds. Buttons: press = say the state aloud, double = clear the count, hold = sound warnings on or off.
  - Video: any; pause it to simulate a failure. Test: LIVE while playing, STOPPED after a pause, LIVE again.
- [x] **4. Second Look** (`second-look`) - **AI**
  - Complaint: a wrong answer looks as sure as a right one. [AppleVis](https://www.applevis.com/comment/167831)
  - Solves it: you ask twice, from two angles; it shows whether the answers agree.
  - You see: answer 1, then SAME or DIFFERENT with both. Buttons: press = ask (one question each), double = speak, hold = start again.
  - Video: objects and labels, not medicine or food safety. Test (fake AI): equal answers say SAME, unequal say DIFFERENT, one call per press.
- [x] **5. Too Loud?** (`too-loud`)
  - Complaint: captions were useless in a noisy restaurant. [Hearing Tracker](https://forum.hearingtracker.com/t/captify-pro-live-caption-glasses/106368)
  - Solves it: tells you beforehand whether a spot is quiet enough, and remembers the quietest one.
  - You see: GOOD, MOVE CLOSER or TOO LOUD and a bar. Buttons: press = remember this spot, double = forget spots, hold = say it.
  - Video: walking through a busy place. Test: silence gives GOOD, loud sound gives TOO LOUD.
- [x] **6. Bright Side** (`bright-side`)
  - Complaint: text cannot be read against bright places. [Trustpilot](https://www.trustpilot.com/review/www.evenrealities.com)
  - Solves it: finds the darkest part of the view and moves the text there, larger when everything is bright.
  - You see: your note in the darkest corner. Buttons: press = next note, double = lock the place, hold = go back to the middle. Speech box = new note.
  - Video: outdoors with sky and shade. Test: with a bright left half, text moves right, and the other way round.
- [x] **7. Shot Check** (`shot-check`)
  - Complaint: you find out later that the photo was bad. [Hacker News](https://news.ycombinator.com/item?id=37678860)
  - Solves it: checks a picture at once for blur, darkness and glare.
  - You see: KEEP, or RETAKE with the reason. Buttons: press = take and check, double = keep anyway, hold = totals.
  - Video: walking, with dark and bright places. Test: a sharp picture says KEEP, a blurred and a dark one say RETAKE with the right reason.
- [x] **8. Ask First** (`ask-first`)
  - Complaint: nobody notices the recording light. [CHI study](https://dl.acm.org/doi/10.1145/3613904.3642242)
  - Solves it: the glasses say aloud that a photo is coming and count down, and any press cancels.
  - You see: camera state, the countdown, photos taken. Buttons: press = announce or cancel, double = delete the last photo, hold = delete all.
  - Video: with friends who agreed. Test: words are spoken before the picture; a press during the countdown means no photo.
- [x] **9. Button Coach** (`button-coach`)
  - Complaint: controls feel erratic. [Engadget](https://www.engadget.com/2288658/even-realities-g2-smart-glasses-review/)
  - Solves it: a short drill that shows which press you mix up, and with what.
  - You see: "Do: DOUBLE", then right or wrong and the score. Buttons: all three are the exercise.
  - Video: none needed. Test: right and wrong presses are counted correctly, and the mixed-up pair is named.
- [x] **10. Still Saver** (`still-saver`)
  - Complaint: under two hours of battery in constant use. [Tom's Guide](https://www.tomsguide.com/computing/smart-glasses/rokid-ai-glasses-style-review)
  - Solves it: keeps a picture only when the view changed, and shows how much work that saves. It counts pictures; it does not claim battery hours.
  - You see: "Skipped 82%". Buttons: press = more or less sensitive, double = reset, hold = say it.
  - Video: long, with calm parts. Test: a still video skips over 80%, a changing one under 50%.
- [x] **11. Fit My Eye** (`fit-my-eye`)
  - Complaint: captions only visible with the glasses low on the nose. [Hearing Tracker](https://forum.hearingtracker.com/t/even-realities-review/111040)
  - Solves it: like an eye chart: finds which part of the display you see well and the smallest size you can read.
  - You see: a test word in different places and sizes, then your result. Buttons: press = I can read it, double = I cannot, hold = start again.
  - Video: none needed. Test: refusing two places leaves the other three as the result, still there after a restart.
- [x] **12. Word for Word** (`word-for-word`) - **AI**
  - Complaint: summaries instead of the text. [AppleVis](https://www.applevis.com/forum/assistive-technology/my-thoughts-meta-seleste-glasses)
  - Solves it: asks for the exact words, shows them in pages and marks unreadable words as [?]. Envision reads full pages too; the open gaps are the difference.
  - You see: page 1/3 and the number of gaps. Buttons: press = read, then next page; double = page back; hold = new text.
  - Video: signs, posters, menus. Test (fake AI): long text is split without losing a word, and gaps are counted.
- [x] **13. Question Catcher** (`question-catcher`)
  - Complaint: in a group you lose track of what was said to you. [Hearing Tracker](https://forum.hearingtracker.com/t/what-are-the-best-caption-reading-glasses/104215)
  - Solves it: lets normal talk pass and holds questions until you have answered.
  - You see: the open question large, and how many more. Buttons: press = answered, double = bring it back, hold = clear.
  - Video: any conversation. Test: two questions among four lines are held; statements are not.
- [x] **14. Say Again** (`say-again`)
  - Complaint: noise makes parts of a sentence disappear. [Hearing Tracker](https://forum.hearingtracker.com/t/smart-glasses-experience/92703)
  - Solves it: instead of "what?", it speaks a question that repeats what you did catch.
  - You see: the sentence it will say. Buttons: press = say it, double = another wording, hold = "please face me".
  - Video: any conversation. Test: after "we meet at the station" the spoken sentence contains "the station".
- [x] **15. Number Lock** (`number-lock`)
  - Complaint: text is gone before you can use it. [Engadget](https://www.engadget.com/2268183/new-york-times-cooking-is-coming-to-metas-ai-and-display-glasses/)
  - Solves it: times, prices, platforms and other numbers stay while the talk moves on.
  - You see: up to three numbers, each with its words. Buttons: press = next, double = drop this one, hold = clear.
  - Video: a station or a shop. Test: "platform 4 at 9:15" stays after three later lines without numbers.
- [x] **16. Aim Assist** (`aim-assist`)
  - Complaint: point, take a picture, ask, again and again. [PMC study](https://pmc.ncbi.nlm.nih.gov/articles/PMC13246143/)
  - Solves it: free object finder that says which way to turn until the whole thing is in the picture. Phone apps guide you to objects; this one is about fitting the picture.
  - You see: an arrow and one word, then HOLD STILL. Buttons: press = next object, double = say it, hold = automatic.
  - Video: slowly looking over a table. Test: an object at the left edge gives LEFT, a centred one HOLD STILL.
- [x] **17. Last Seen** (`last-seen`)
  - Complaint: glasses only know the picture of this moment. [PMC study](https://pmc.ncbi.nlm.nih.gov/articles/PMC13246143/)
  - Solves it: remembers when and on which side everyday things were last in view.
  - You see: "cup, 12 s ago, left". Buttons: press = next thing, double = say it, hold = forget everything.
  - Video: walking around at home. Test: a cup that leaves the view is still listed with its time.
- [x] **18. Eye Rest** (`eye-rest`)
  - Complaint: headache and eye strain. [Hearing Tracker](https://forum.hearingtracker.com/t/even-realities-review/111040)
  - Solves it: counts how long the display was lit, then switches it off for a while. General comfort, not medical advice. A 20-20-20 research prototype exists (Tiger, 2019); this one counts lit time only.
  - You see: lit time, then an empty display. Buttons: press = display on or off, double = change the limit, hold = reset.
  - Video: any. Test: with a short limit the display goes empty by itself and returns; time off is not counted.
- [x] **19. Told Me** (`told-me`)
  - Complaint: long instructions are hard to remember. [ACM study](https://dl.acm.org/doi/10.1145/3797867.3829018)
  - Solves it: cuts spoken directions into steps that stay until you press.
  - You see: "Step 2 of 4" and the step. Buttons: press = done, double = back, hold = forget.
  - Video: somebody explaining something. Test: one long sentence becomes four steps, and a restart keeps your place.
- [x] **20. Say It Right** (`say-it-right`)
  - Complaint: "3/4 cups" was read as 34 cups. [Yahoo Tech](https://tech.yahoo.com/wearables/articles/smart-glasses-cooking-easier-heres-181000553.html)
  - Solves it: turns fractions, units, ranges and degrees into words before speaking, and shows both.
  - You see: the written and the spoken version. Buttons: press = say again, double = slower, hold = clear.
  - Video: cooking or DIY. Test: "3/4 cup" is spoken as "three quarters of a cup", never as 34.

## The other 20 ideas

None of these was built.

Backups for an app that fails three times. **Skipped: no app failed, so none was needed.**

1. **Not Now** - holds messages until nobody is talking (problem 13)
2. **Level Head** - shows how tilted the camera is (8)
3. **Walk Mode** - less text while you move (2)
4. **What Changed** - marks the part of the view that changed (1)
5. **Where Am I** - AI says which recipe step the counter looks like (1)

**Skipped**, each with its reason:

6. **Did I?** - logs "salt added 2 min ago". Dropped: ["Already...?"](https://apps.apple.com/us/app/already/id6756595701) is close.
7. **Step Keeper** - recipe steps that stay. Dropped: recipe apps such as [StepChef](https://apps.apple.com/us/app/stepchef/id6757906313) are close.
8. **Object Guide** - leads your hand to an object. Dropped: [Find My Things](https://www.microsoft.com/en-us/research/story/find-my-things/) does it.
9. **Camera Glasses Alarm** - warns about others' glasses. Dropped: several exist, and it needs Bluetooth.
10. **Plain Teleprompter** - dropped: built into Even glasses.
11. **Calm Breath** - dropped: in the Even app store.
12. **Smudge Alarm** - dropped: too close to Shot Check.
13. **Slow Down** - warns when you turn too fast for photos. Dropped: too close to Shot Check.
14. **Eye Contact** - empties the display when someone talks. Dropped: too close to Not Now.
15. **Battery Planner** - dropped: the emulator has no battery, so numbers would be invented.
16. **Voice Pace** - tells you when you talk too fast. Dropped: needs real speech recognition to be useful.
17. **Turn Taker** - shows who talks most. Dropped: cannot tell voices apart honestly.
18. **Tint Test** - finds the text colour you see best. Dropped: too close to Fit My Eye.
19. **Message Digest** - AI shortens messages. Dropped: AI may only be asked about pictures here.
20. **Return Helper** - keeps receipts for refunds. Dropped: support is not a glasses problem.

## Result

All 20 apps and all emulator items are ticked. The full browser suite passed at the end, twice in a row.
