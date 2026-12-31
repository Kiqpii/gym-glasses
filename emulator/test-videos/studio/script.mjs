// The script of all test clips: who says what, what is heard and seen, which
// button is pressed, and the answer key. The keys were written before any app was run.
//
// lines    id, who, say, and either `at` (second) or `gap` (seconds after the line before; below 0 = interrupts)
// presses  at (second) or after (line id) + plus
// checks   from / until in seconds, or after (line id): from its end until `within` seconds later
//          show   all of these must be on the display at the same moment ("a|b" = either)
//          never  none of these may appear in that time
//          range  a number on the display, as [pattern, least, most]
//          where  on which side of the display the light is: left, right, middle
//          said   the glasses say this aloud
// ai       answers of the pretend AI, in order. No real AI is ever asked.
const V = { maya: 'af_heart', tom: 'am_michael', gran: 'bf_emma', ana: 'af_bella', ben: 'am_puck', carl: 'bm_george', dana: 'bf_isabella', me: 'am_fenrir', guard: 'bm_fable', lena: 'af_nicole', sam: 'am_echo', kim: 'af_kore', announcer: 'bf_isabella' };
export const VOICES = V;

export const CLIPS = [
  { id: 'turn-lines-a', scene: 'cafe', seconds: 27, title: 'Two friends in a quiet cafe', hard: '',
    sounds: [['room', 0.004], ['cafe', 0.006]],
    lines: [{ id: '1', who: 'maya', say: 'I finally booked the tickets for the concert.', at: 2.5 }, { id: '2', who: 'tom', say: 'Great, how much were they?', gap: 1.6 }, { id: '3', who: 'maya', say: 'Only thirty euros each.', gap: 1.6 }, { id: '4', who: 'me', say: 'I would love to come with you.', gap: 1.8 }],
    presses: [{ kind: 'single', after: '4', plus: 2.5 }],
    checks: [{ after: '1', within: 3, show: ['booked the tickets'] }, { after: '2', within: 3, show: ['how much were they'] }, { after: '3', within: 3, show: ['thirty euros|30 euros|€30'] }, { after: '4', plus: 2.5, within: 4, show: ['Me: I would love'] }] },
  { id: 'turn-lines-b', scene: 'meeting', seconds: 24, title: 'Four people talk fast and interrupt each other', hard: 'fast speech, interruptions, a noisy projector',
    sounds: [['fan', 0.012]],
    lines: [{ id: '1', who: 'ana', say: 'So the delivery is late again, and the customer called twice this morning.', at: 2, speed: 1.25 }, { id: '2', who: 'ben', say: 'Mm-hmm.', gap: -0.3 }, { id: '3', who: 'carl', say: 'Did anyone call them back?', gap: 0.2, speed: 1.2 }, { id: '4', who: 'ana', say: 'Not yet, I was waiting for the new date.', gap: -0.25, speed: 1.25 }, { id: '5', who: 'dana', say: 'Tell them Friday, that is safe.', gap: 0.15, speed: 1.15 }],
    checks: [{ after: '1', within: 3, show: ['called twice'] }, { after: '3', within: 3, show: ['call them back'] }, { after: '4', within: 3, show: ['waiting for the new date'] }, { after: '5', within: 4, show: ['tell them friday'] }] },

  { id: 'catch-up-a', scene: 'living', seconds: 28, title: 'Grandmother tells a story, slowly', hard: '',
    sounds: [['room', 0.004], ['clock', 0.006]],
    lines: [{ id: '1', who: 'gran', say: 'When I was young, we lived near the sea.', at: 2.5, speed: 0.92 }, { id: '2', who: 'gran', say: 'Every morning my father went out in a small boat.', gap: 2, speed: 0.92 }, { id: '3', who: 'gran', say: 'He always came back with fish and a story.', gap: 2, speed: 0.92 }],
    checks: [{ after: '1', within: 3, show: ['near the sea', 'up to date'] }, { after: '2', within: 3, show: ['small boat', 'up to date'] }, { after: '3', within: 4, show: ['fish and a story', 'up to date'] }] },
  { id: 'catch-up-b', scene: 'bar', seconds: 30, title: 'A flood of short sentences in a full bar', hard: 'very fast speech, crowd and music',
    sounds: [['crowd', 0.022], ['music', 0.01]],
    lines: [{ id: '1', who: 'ben', say: 'You will not believe what happened today.', at: 2.5, speed: 1.35 }, { id: '2', who: 'ben', say: 'I lost my keys on the bus.', gap: 0.12, speed: 1.35 }, { id: '3', who: 'ben', say: 'Then the driver called my name.', gap: 0.12, speed: 1.35 }, { id: '4', who: 'ben', say: 'He had found them under a seat.', gap: 0.12, speed: 1.35 }, { id: '5', who: 'ben', say: 'So I bought him a coffee.', gap: 0.12, speed: 1.35 }],
    checks: [{ after: '1', within: 5, show: ['believe what happened'] }, { after: '3', within: 4, show: ['waiting'] }, { after: '3', within: 12, show: ['driver called my name'] }, { after: '5', within: 12, show: ['bought him a coffee', 'up to date'] }] },

  { id: 'link-light-a', scene: 'street', seconds: 24, title: 'A normal walk down the street', hard: '',
    sounds: [['traffic', 0.012], ['birds', 0.006], ['steps', 0.02]],
    checks: [{ from: 4, until: 23, show: ['LIVE'], never: ['STOPPED'] }, { from: 18, until: 23, show: ['0 stops'] }] },
  { id: 'link-light-b', scene: 'underpass', seconds: 32, title: 'The camera freezes in a dim underpass', hard: 'dim, almost still picture, then frozen for 9 seconds',
    sounds: [['rumble', 0.012], ['steps', 0.012]], freeze: [12, 21],
    checks: [{ from: 4, until: 12, show: ['LIVE'], never: ['STOPPED'] }, { from: 15, until: 20.5, show: ['STOPPED', 'picture'] }, { from: 21.5, until: 26, show: ['LIVE', '1 stop'] }] },

  { id: 'second-look-a', scene: 'kitchen', seconds: 25, title: 'A red mug, seen from two sides', hard: '',
    sounds: [['room', 0.004], ['fridge', 0.005]], ai: ['red mug', 'a red mug'],
    presses: [{ kind: 'single', at: 6 }, { kind: 'single', at: 15 }],
    checks: [{ from: 6, until: 11, show: ['red mug', 'press again'] }, { from: 15, until: 21, show: ['SAME'] }] },
  { id: 'second-look-b', scene: 'shop', seconds: 28, title: 'A can behind other cans, with glare', hard: 'clutter and glare; the two answers do not agree',
    sounds: [['fan', 0.01], ['cafe', 0.008]], ai: ['blue can, number 12', 'blue can, number 72'],
    presses: [{ kind: 'single', at: 7 }, { kind: 'single', at: 17 }],
    checks: [{ from: 7, until: 12, show: ['number 12', 'press again'] }, { from: 17, until: 23, show: ['DIFFERENT', 'number 12', 'number 72'] }] },

  { id: 'too-loud-a', scene: 'library', seconds: 22, title: 'A quiet library', hard: '',
    sounds: [['room', 0.004]],
    lines: [{ id: '1', who: 'lena', say: 'The reading room is just over there.', at: 9 }],
    checks: [{ from: 7, until: 21, show: ['GOOD'], never: ['TOO LOUD', 'MOVE CLOSER'] }] },
  { id: 'too-loud-b', scene: 'bar', seconds: 36, title: 'From a loud bar to a calmer corner', hard: 'loud crowd and music, the level changes on the way',
    sounds: [['crowd', [[0, 0.12], [15, 0.12], [19, 0.035], [36, 0.035]]], ['music', [[0, 0.07], [15, 0.07], [19, 0.012], [36, 0.012]]]],
    presses: [{ kind: 'single', at: 12 }],
    checks: [{ from: 6, until: 14, show: ['TOO LOUD'] }, { from: 24, until: 35, show: ['MOVE CLOSER', 'quietest so far'] }, { from: 26, until: 35, never: ['TOO LOUD'], show: ['MOVE CLOSER'] }] },

  { id: 'bright-side-a', scene: 'living-window', seconds: 26, title: 'A bright window beside a dark bookcase', hard: '',
    sounds: [['room', 0.004], ['birds', 0.004]],
    lines: [{ id: '1', who: 'maya', say: 'Turn right at the old bridge.', at: 3 }],
    checks: [{ after: '1', within: 4, show: ['old bridge'] }, { from: 8, until: 12, where: 'left' }, { from: 18, until: 25, where: 'right' }] },
  { id: 'bright-side-b', scene: 'snow', seconds: 30, title: 'Low sun on snow, then a dark porch', hard: 'everything is bright, glare, wind',
    sounds: [['wind', 0.02], ['steps', 0.01]],
    lines: [{ id: '1', who: 'tom', say: 'Meet me at the blue gate.', at: 4 }],
    checks: [{ after: '1', within: 4, show: ['blue gate'] }, { from: 9, until: 13, where: 'middle' }, { from: 21, until: 29, where: 'left' }] },

  { id: 'shot-check-a', scene: 'museum', seconds: 22, title: 'A calm look at a painting', hard: '',
    sounds: [['room', 0.006]], presses: [{ kind: 'single', at: 8 }, { kind: 'long', at: 15 }],
    checks: [{ from: 8, until: 12, show: ['KEEP', 'sharp and clear'] }, { from: 15, until: 20, show: ['1 good of 1'] }] },
  { id: 'shot-check-b', scene: 'museum-hard', seconds: 34, title: 'Head turning, a dark room, a bright window', hard: 'motion blur, darkness and glare, one after the other',
    sounds: [['room', 0.006], ['steps', 0.01]],
    presses: [{ kind: 'single', at: 5 }, { kind: 'single', at: 14 }, { kind: 'single', at: 22 }, { kind: 'single', at: 29.5 }],
    checks: [{ from: 5, until: 9, show: ['RETAKE', 'blurred'] }, { from: 14, until: 18, show: ['RETAKE', 'too dark'] }, { from: 22, until: 26, show: ['RETAKE', 'too bright'] }, { from: 29.5, until: 33, show: ['KEEP', 'sharp and clear'] }] },

  { id: 'ask-first-a', scene: 'park', seconds: 26, title: 'A friend in the park says yes', hard: '',
    sounds: [['birds', 0.008], ['wind', 0.004]], presses: [{ kind: 'single', at: 4 }],
    lines: [{ id: '1', who: 'maya', say: 'Sure, go ahead!', at: 6 }],
    checks: [{ from: 4, until: 7, show: ['ASKING'] }, { from: 6, until: 18, show: ['photo in 1'] }, { from: 8, until: 22, show: ['1 photo'] }] },
  { id: 'ask-first-b', scene: 'party', seconds: 26, title: 'A guest at a loud party says no', hard: 'music, crowd, moving lights',
    sounds: [['crowd', 0.02], ['music', 0.014]], presses: [{ kind: 'single', at: 5 }],
    lines: [{ id: '1', who: 'sam', say: "Oh no, please don't.", at: 6, speed: 1.15 }],
    checks: [{ from: 5, until: 7.5, show: ['ASKING'] }, { after: '1', within: 3, show: ['they said no'] }, { from: 8, until: 25, never: ['1 photo'], show: ['0 photos'] }] },

  { id: 'still-saver-a', scene: 'desk', seconds: 28, title: 'Reading at a desk', hard: '',
    sounds: [['room', 0.004], ['clock', 0.004]],
    checks: [{ from: 20, until: 27, range: ['(\\d+)%', 80, 100] }] },
  { id: 'still-saver-b', scene: 'street-busy', seconds: 28, title: 'Walking through a busy street, looking around', hard: 'everything moves all the time',
    sounds: [['traffic', 0.03], ['crowd', 0.01], ['steps', 0.02]],
    checks: [{ from: 20, until: 27, range: ['(\\d+)%', 0, 50] }] },

  { id: 'word-for-word-a', scene: 'door', seconds: 22, title: 'A clear note on a door', hard: '',
    sounds: [['room', 0.004], ['birds', 0.004]], ai: ['Back at 2:30. Please ring the bell and wait.'], presses: [{ kind: 'single', at: 7 }],
    checks: [{ from: 7, until: 14, show: ['Back at 2:30', 'ring the bell', '0 words unclear'] }] },
  { id: 'word-for-word-b', scene: 'menu', seconds: 30, title: 'A menu board with glare and a hidden corner', hard: 'glare, a tilted view, words covered by a plant',
    sounds: [['cafe', 0.012], ['music', 0.006]], ai: ['Soup of the day [?] with fresh bread 6.50. Kitchen closes at [?]. Please order and pay at the bar.'],
    presses: [{ kind: 'single', at: 8 }, { kind: 'single', at: 17 }],
    checks: [{ from: 8, until: 15, show: ['soup of the day [?]', '2 words unclear'] }, { from: 17, until: 25, show: ['pay at the bar', 'page 2/2'] }] },

  { id: 'question-catcher-a', scene: 'kitchen-friend', seconds: 28, title: 'A friend offers soup', hard: '',
    sounds: [['room', 0.004], ['fridge', 0.005]],
    lines: [{ id: '1', who: 'maya', say: 'I made a big pot of soup.', at: 2.5 }, { id: '2', who: 'maya', say: 'Would you like some?', gap: 1.4 }, { id: '3', who: 'maya', say: 'The bread is still warm.', gap: 2.4 }, { id: '4', who: 'maya', say: 'Can you pass me the salt?', gap: 4 }],
    presses: [{ kind: 'single', after: '3', plus: 2.5 }],
    checks: [{ after: '1', within: 1.4, show: ['no open question', 'pot of soup'] }, { after: '2', within: 3, show: ['would you like some'] }, { after: '3', within: 2, show: ['would you like some', 'bread is still warm'] }, { after: '3', plus: 2.6, within: 1.4, show: ['no open question'] }, { after: '4', within: 4, show: ['pass me the salt'] }] },
  { id: 'question-catcher-b', scene: 'party', seconds: 28, title: 'Two questions in a noisy party talk', hard: 'fast speech, crowd, music, a sentence that only sounds like a question',
    sounds: [['crowd', 0.02], ['music', 0.014]],
    lines: [{ id: '1', who: 'sam', say: 'Sorry, it is so loud in here.', at: 2.5, speed: 1.2 }, { id: '2', who: 'sam', say: 'Do you still work at the hospital?', gap: 0.4, speed: 1.2 }, { id: '3', who: 'sam', say: 'My sister started there last week.', gap: 0.4, speed: 1.2 }, { id: '4', who: 'kim', say: 'What time are you leaving?', gap: 0.5, speed: 1.2 }, { id: '5', who: 'kim', say: 'What he said to me was very kind.', gap: 0.5, speed: 1.2 }],
    presses: [{ kind: 'single', after: '5', plus: 4 }],
    checks: [{ after: '2', within: 2.5, show: ['work at the hospital'] }, { after: '4', within: 3, show: ['work at the hospital', '+1 more'] }, { after: '5', within: 3.5, show: ['+1 more', 'very kind'], never: ['+2 more'] }, { after: '5', plus: 4.1, within: 5, show: ['what time are you leaving'] }] },

  { id: 'say-again-a', scene: 'station', seconds: 24, title: 'A train horn hides the end of a sentence', hard: '',
    sounds: [['station', 0.008]], effects: [{ kind: 'horn', after: '1', plus: 0.15, seconds: 2.5, level: 0.16 }],
    lines: [{ id: '1', who: 'guard', say: 'Your train to York leaves from the', at: 3 }],
    presses: [{ kind: 'single', after: '1', plus: 6 }],
    checks: [{ after: '1', within: 6, show: ['leaves from the', 'what came after that'] }, { after: '1', plus: 6, within: 6, said: ['what came after that'] }] },
  { id: 'say-again-b', scene: 'roadworks', seconds: 30, title: 'A drill hides the start of a sentence', hard: 'traffic and a drill',
    sounds: [['traffic', 0.022]], effects: [{ kind: 'drill', at: 2, seconds: 3, level: 0.12 }],
    lines: [{ id: '1', who: 'tom', say: 'and then you have to change at the big station.', at: 5.3, speed: 1.1 }, { id: '2', who: 'tom', say: 'The museum closes at six.', gap: 5, speed: 1.1 }],
    checks: [{ after: '1', within: 4, show: ['the big station', 'what came before that'] }, { after: '2', within: 4, show: ['did you say', 'closes at six|closes at 6'] }] },

  { id: 'number-lock-a', scene: 'station', seconds: 27, title: 'A clear announcement at the station', hard: '',
    sounds: [['station', 0.006]],
    lines: [{ id: '1', who: 'announcer', say: 'The nine forty train to Bristol leaves from platform seven.', at: 3 }, { id: '2', who: 'announcer', say: 'Please have your tickets ready.', gap: 1.5 }],
    checks: [{ after: '1', within: 4, show: ['9:40|9.40|nine forty|940', 'platform 7|platform seven'] }, { after: '2', within: 5, show: ['9:40|9.40|nine forty|940', 'platform 7|platform seven', 'tickets ready'] }] },
  { id: 'number-lock-b', scene: 'street-busy-friend', seconds: 32, title: 'A phone number and a price in traffic', hard: 'fast speech, traffic, a long number, a correction',
    sounds: [['traffic', 0.022], ['crowd', 0.006]],
    lines: [{ id: '1', who: 'sam', say: 'Call me on zero seven seven, nine one two, four five six.', at: 3, speed: 1.15 }, { id: '2', who: 'sam', say: 'It costs twenty three pounds, no, sorry, twenty five pounds.', gap: 2.5, speed: 1.2 }, { id: '3', who: 'sam', say: 'We are in room two hundred and fourteen.', gap: 1.5, speed: 1.2 }],
    checks: [{ after: '1', within: 4, show: ['077 912 456|077912456|077-912-456|0 7 7 9 1 2 4 5 6|zero seven seven nine one two four five six'] }, { after: '2', within: 3.5, show: ['25 pounds|£25|twenty five pounds'] }, { after: '3', within: 5, show: ['room 214|room two hundred and fourteen'] }] },

  { id: 'aim-assist-a', scene: 'cup-table', seconds: 26, title: 'One cup on an empty table', hard: '',
    sounds: [['room', 0.004]],
    checks: [{ from: 5, until: 10, show: ['LEFT', 'cup'] }, { from: 17, until: 25, show: ['HOLD STILL', 'cup'] }] },
  { id: 'aim-assist-b', scene: 'desk-clutter', seconds: 30, title: 'A laptop on a messy desk in the evening', hard: 'clutter, dim light, a moving head',
    sounds: [['room', 0.006], ['rain', 0.01]],
    checks: [{ from: 5, until: 11, show: ['RIGHT', 'laptop'] }, { from: 20, until: 29, show: ['HOLD STILL', 'laptop'] }] },

  { id: 'last-seen-a', scene: 'two-things', seconds: 30, title: 'A laptop and a cup, then a look away', hard: '',
    sounds: [['room', 0.004]], presses: [{ kind: 'single', at: 16 }, { kind: 'single', at: 20 }, { kind: 'single', at: 24 }],
    checks: [{ from: 4, until: 10, show: ['in view now', 'laptop|cup'] }, { from: 15, until: 29, show: ['laptop', 'on the left', 's ago'] }, { from: 15, until: 29, show: ['cup', 'on the right', 's ago'] }] },
  { id: 'last-seen-b', scene: 'living-clutter', seconds: 34, title: 'A bottle in a cluttered room, seen for a moment', hard: 'clutter, dim light, a quick look',
    sounds: [['room', 0.005], ['rain', 0.012]], presses: [15, 18, 21, 24, 27, 30].map((at) => ({ kind: 'single', at })),
    checks: [{ from: 6, until: 14, show: ['bottle|book|potted plant|chair|couch|laptop|vase'] }, { from: 15, until: 33, show: ['bottle', 'on the left', 's ago'] }] },

  { id: 'told-me-a', scene: 'street-friend', seconds: 32, title: 'Clear directions from a passer-by', hard: '',
    sounds: [['traffic', 0.006], ['birds', 0.006]],
    lines: [{ id: '1', who: 'gran', say: 'Go straight down this street.', at: 2.5 }, { id: '2', who: 'gran', say: 'Turn left at the bakery, then cross the bridge.', gap: 1.5 }, { id: '3', who: 'gran', say: 'The hotel is on your right.', gap: 1.5 }],
    presses: [{ kind: 'single', after: '3', plus: 3.5 }, { kind: 'single', after: '3', plus: 7 }],
    checks: [{ after: '1', within: 3, show: ['go straight down this street', 'step 1 of 1'] }, { after: '2', within: 3, show: ['go straight', 'step 1 of 3'] }, { after: '3', plus: 3.6, within: 3, show: ['turn left at the bakery', 'step 2 of'] }, { after: '3', plus: 7.1, within: 4, show: ['cross the bridge', 'step 3 of'] }] },
  { id: 'told-me-b', scene: 'street-busy-friend', seconds: 34, title: 'Fast directions with a shopping list, in traffic', hard: 'fast speech, traffic, several steps in one breath, a list',
    sounds: [['traffic', 0.022], ['crowd', 0.006]],
    lines: [{ id: '1', who: 'sam', say: 'Take the second left, go past the school, then turn right at the roundabout.', at: 2.5, speed: 1.25 }, { id: '2', who: 'sam', say: 'And buy salt, pepper and oil on the way.', gap: 1, speed: 1.25 }],
    presses: [4, 8, 12].map((plus) => ({ kind: 'single', after: '2', plus })),
    checks: [{ after: '1', within: 4, show: ['second left', 'step 1 of 3'], never: ['go past the school'] }, { after: '2', plus: 4.1, within: 3.5, show: ['go past the school', 'step 2 of 4'] }, { after: '2', plus: 8.1, within: 3.5, show: ['turn right at the roundabout', 'step 3 of 4'] }, { after: '2', plus: 12.1, within: 4, show: ['salt, pepper and oil', 'step 4 of 4'] }] },

  { id: 'say-it-right-a', scene: 'kitchen-friend', seconds: 27, title: 'A recipe, read slowly', hard: '',
    sounds: [['room', 0.004], ['fridge', 0.005]],
    lines: [{ id: '1', who: 'maya', say: 'Add three quarters of a cup of milk.', at: 3 }, { id: '2', who: 'maya', say: 'Bake it at one hundred and eighty degrees.', gap: 5 }],
    checks: [{ after: '1', within: 4, show: ['three quarters of a cup'] }, { after: '1', within: 6, said: ['three quarters of a cup'] }, { after: '2', within: 5, show: ['180 degrees|one hundred and eighty degrees|one hundred eighty degrees'] }] },
  { id: 'say-it-right-b', scene: 'kitchen-busy', seconds: 32, title: 'Amounts in a busy kitchen', hard: 'fast speech, a fan, sizzling, several amounts in one sentence',
    sounds: [['fan', 0.014], ['sizzle', 0.014]],
    lines: [{ id: '1', who: 'ben', say: 'Use one and a half teaspoons of salt, and two to three cloves of garlic.', at: 3, speed: 1.2 }, { id: '2', who: 'ben', say: 'Then add five hundred milliliters of water.', gap: 5, speed: 1.2 }],
    checks: [{ after: '1', within: 5, show: ['one and a half teaspoons', 'two to three cloves|2 to 3 cloves'] }, { after: '2', within: 5, show: ['500 milliliters|500 millilitres|five hundred milliliters|five hundred millilitres'] }] },

  // The app starts with the sample workout: Squat 3 x 8 (90 s rest), Bench press 3 x 10 (60 s), Row 3 x 12 (60 s).
  { id: 'gym-sets-a', app: 'glasses-gym', scene: 'gym', seconds: 30, title: 'A quiet gym, first sets of squats', hard: '',
    sounds: [['room', 0.006], ['fan', 0.004]],
    presses: [{ kind: 'single', at: 7 }, { kind: 'single', at: 15 }, { kind: 'long', at: 22 }],
    checks: [{ from: 2, until: 6.5, show: ['Squat', 'Set 1/3', '8 reps', 'GO'] }, { from: 7.2, until: 14.5, show: ['Next: set 2/3', '1:2'], never: ['Set 1/3'] }, { from: 13, until: 14.5, show: ['1:23|1:22|1:24'] }, { from: 15.2, until: 21.5, show: ['Set 2/3', 'GO'] }, { from: 22.2, until: 29, show: ['Bench press', 'Set 1/3', '10 reps'], never: ['Squat'] }] },
  { id: 'gym-sets-b', app: 'glasses-gym', scene: 'gym-busy', seconds: 34, title: 'A busy gym, wrong presses and corrections', hard: 'loud music, people, a moving head, presses by mistake that must be undone',
    sounds: [['music', 0.03], ['crowd', 0.012]],
    presses: [{ kind: 'single', at: 5 }, { kind: 'single', at: 8 }, { kind: 'double', at: 11 }, { kind: 'long', at: 15 }, { kind: 'double', at: 19 }, { kind: 'long', at: 23 }, { kind: 'long', at: 26 }, { kind: 'long', at: 29 }],
    checks: [{ from: 5.2, until: 7.8, show: ['Next: set 2/3', '1:2'] }, { from: 8.2, until: 10.8, show: ['Set 2/3', 'GO'] }, { from: 11.4, until: 14.8, show: ['Next: set 2/3', '1:2'], never: ['GO'] }, { from: 15.2, until: 18.8, show: ['Bench press'] }, { from: 19.4, until: 22.8, show: ['Squat', 'Next: set 2/3'] }, { from: 26.2, until: 28.8, show: ['Row', 'Set 1/3', '12 reps'] }, { from: 29.2, until: 33, show: ['DONE', '1/9 sets'] }] },
];
