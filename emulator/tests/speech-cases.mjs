// Ten messy, realistic things people say for each speech app, with what the app
// should make of them. Written before the apps were improved. Do not change an
// expectation to make an app pass.
export const CASES = {
  // steps: the exact list of steps
  'told-me': [
    { say: ['Go down the hall, take the second left, knock on the blue door'], steps: ['Go down the hall', 'Take the second left', 'Knock on the blue door'] },
    { say: ['add salt, pepper and oil, then stir it for a minute'], steps: ['Add salt, pepper and oil', 'Stir it for a minute'] },
    { say: ["um okay so first you uh turn off the water, and then you've got to unscrew the cap"], steps: ['Turn off the water', 'Unscrew the cap'] },
    { say: ['Take the number 9 bus to the station, get off at the last stop and then call me.'], steps: ['Take the number 9 bus to the station', 'Get off at the last stop', 'Call me'] },
    { say: ['Buy milk, eggs, bread and two lemons.'], steps: ['Buy milk, eggs, bread and two lemons'] },
    { say: ['Before you open the door, press the green button.'], steps: ['Before you open the door, press the green button'] },
    { say: ['Preheat the oven to 180 degrees.', 'Chop the onion, the carrot and the celery, put everything in the pan.', "After that, let it cook for twenty minutes, okay?"], steps: ['Preheat the oven to 180 degrees', 'Chop the onion, the carrot and the celery', 'Put everything in the pan', 'Let it cook for twenty minutes'] },
    { say: ['Go straight on, past the church, until you see a small bakery, then turn right.'], steps: ['Go straight on, past the church, until you see a small bakery', 'Turn right'] },
    { say: ['Fill in the form and sign it, bring it to desk 4, and wait there.'], steps: ['Fill in the form and sign it', 'Bring it to desk 4', 'Wait there'] },
    { say: ['If the light is red, wait. Next, hold the button, count to ten, let go.'], steps: ['If the light is red, wait', 'Hold the button', 'Count to ten', 'Let go'] },
  ],
  // keeps: every kept number, newest first. Each must contain the text given.
  'number-lock': [
    { say: ['My number is 0 6 1 2 3 4 5 6 7 8.'], keeps: ['0 6 1 2 3 4 5 6 7 8'] },
    { say: ['Call me on +33 6 12 34 56 78 after 6.'], keeps: ['+33 6 12 34 56 78', 'after 6'] },
    { say: ["it's uh five five five, zero one nine nine"], keeps: ['five five five zero one nine nine'] },
    { say: ['Your booking code is 482 913 and the train leaves at 9:15 from platform 4.'], keeps: ['482 913', 'at 9:15', 'platform 4'] },
    { say: ['The population is 1,250,000, more or less.'], keeps: ['1,250,000'] },
    { say: ['One of them told me that no one was there.'], keeps: [] },
    { say: ['That will be twelve fifty, please.'], keeps: ['twelve fifty'] },
    { say: ['Take twenty-five milliliters, not thirty.'], keeps: ['twenty-five milliliters', 'thirty'] },
    { say: ['Room two hundred and four, second floor.'], keeps: ['Room two hundred and four', 'second floor'] },
    { say: ['The code is 4 7 1 1 star.', "We meet at half past seven, I'll text you."], keeps: ['half past seven', '4 7 1 1'] },
  ],
  // asks: which part is missing (start, end, or none: check the whole). quotes: what it repeats.
  'say-again': [
    { say: ['We will meet at the'], asks: 'end', quotes: 'meet at the' },
    { say: ['Can you pass me the...'], asks: 'end', quotes: 'pass me the' },
    { say: ['...on the table next to the door.'], asks: 'start', quotes: 'to the door' },
    { say: ['The train leaves at quarter past'], asks: 'end', quotes: 'at quarter past' },
    { say: ['I told her that I would'], asks: 'end', quotes: 'that I would' },
    { say: ['You need to take the pink one twice a day.'], asks: 'none', quotes: 'You need to take the pink one twice a day' },
    { say: ['Turn left after the bridge and'], asks: 'end', quotes: 'the bridge and' },
    { say: ['and then your sister called about the party.'], asks: 'start', quotes: 'about the party' },
    { say: ['Did you see my—'], asks: 'end', quotes: 'you see my' },
    { say: ['um the shop closes at, uh'], asks: 'end', quotes: 'shop closes at' },
  ],
  // spoken: the exact words the glasses say
  'say-it-right': [
    { say: ['Flight 5/6 leaves from gate 12.'], spoken: 'Flight 5 slash 6 leaves from gate 12.' },
    { say: ['add 5/6 cup of sugar'], spoken: 'add five sixths of a cup of sugar' },
    { say: ['We meet on 1/2 at the office.'], spoken: 'We meet on 1 slash 2 at the office.' },
    { say: ['Mix in 1/2 of the flour, then 2 1/2 tbsp. of oil'], spoken: 'Mix in one half of the flour, then two and a half tablespoons of oil' },
    { say: ['Simmer for 10–15 mins at 90°'], spoken: 'Simmer for 10 to 15 minutes at 90 degrees' },
    { say: ['chop 1/4 onion and 3/4 lb beef'], spoken: 'chop one quarter onion and three quarters of a pound beef' },
    { say: ['Apartment 3/4, second floor'], spoken: 'Apartment 3 slash 4, second floor' },
    { say: ['Cut it 1 1/2 inches thick'], spoken: 'Cut it one and a half inches thick' },
    { say: ['Bake at 350F for 1 hr 20 min'], spoken: 'Bake at 350 degrees Fahrenheit for 1 hour 20 minutes' },
    { say: ['The score was 3-2 and 5/8 people voted'], spoken: 'The score was 3 to 2 and 5 slash 8 people voted' },
  ],
  // open: the questions held, in order
  'question-catcher': [
    { say: ['so um what do you want to drink'], open: 1 },
    { say: ["I don't know what he wants."], open: 0 },
    { say: ['I got the tickets, do you want to come with us'], open: 1 },
    { say: ['When I was young we had no phones.'], open: 0 },
    { say: ['You coming tomorrow?', 'Yeah, I think so.'], open: 1 },
    { say: ['Anna, can you pass me the bread'], open: 1 },
    { say: ['What a lovely day.'], open: 0 },
    { say: ["it's at eight, isn't it", 'Right, at eight.'], open: 1 },
    { say: ['Which one is yours, the blue or the green one'], open: 1 },
    { say: ['Is he, uh, is he coming too', 'Have a seat, please.', 'Do it like this.'], open: 1 },
  ],
  // large: the text in the big block at the end
  'turn-lines': [
    { say: ['The train is late again.', 'Mm-hmm.'], large: 'The train is late again.' },
    { say: ['Where did you put the keys?', 'Uh...'], large: 'Where did you put the keys?' },
    { say: ['Did you call the doctor?', 'No.'], large: 'No.' },
    { say: ['I think we should leave at six.', 'Yeah.', 'Yeah.'], large: 'I think we should leave at six.' },
    { say: ['   ', 'Dinner is ready.', ''], large: 'Dinner is ready.' },
    { say: ["Well, you know, I was thinking that maybe, if the weather stays like this, we could all go down to the lake on Sunday and take the kids, and your mother too, if she wants to come along, because she said last week she never gets out."], maxWords: 22, large: 'she never gets out.' },
    { say: ['Do you want tea?', 'press single', 'Yes please.'], large: 'Yes please.' },
    { say: ['Shall we go?', 'Sure.', 'press single'], large: 'Shall we go?' },
    { say: ['[Music]', 'Hello there.'], large: 'Hello there.' },
    { say: ['Hi.', 'Hello.'], large: 'Hello.' },
  ],
  // shown: every line that appears, in order, when all arrive at once
  'catch-up': [
    { say: ['Hi.', 'How are you?', 'Come in.'], shown: ['Hi.', 'How are you?', 'Come in.'] },
    { say: ['', 'Sit down.', '  '], shown: ['Sit down.'] },
    { say: ['Uh...', 'We need to talk about the rent.'], shown: ['We need to talk about the rent.'] },
    { say: ['The meeting moved to Thursday.', 'Um.', 'Bring your laptop.'], shown: ['The meeting moved to Thursday.', 'Bring your laptop.'] },
    { say: ["So the plumber came this morning and he looked at the pipe under the sink, and he said it is not broken but he has to come back on Monday with a new part."], maxWords: 14, joined: true },
    { say: ['Wait.', 'Wait.', 'Wait.', 'The bus is coming.'], shown: ['Wait.', 'The bus is coming.'] },
    { say: ['[Music]', 'Welcome back everybody.'], shown: ['Welcome back everybody.'] },
    { say: ['No.', 'Yes.', 'No.'], shown: ['No.', 'Yes.', 'No.'] },
    { say: ['Dr. Smith is here.', "It's 3.5 miles."], shown: ['Dr. Smith is here.', "It's 3.5 miles."] },
    { say: ['Take the red folder, not the blue one, to room twelve before lunch, and please ask Maria to sign both pages at the bottom before you leave.', 'Thanks.'], maxWords: 14, joined: true },
  ],
};

// Five more for each app, written after the first improvement and scored once
// before any further change: a check that the rules are general.
export const FRESH = {
  'told-me': [
    { say: ['Walk to the corner, cross the street, and ring the bell twice.'], steps: ['Walk to the corner', 'Cross the street', 'Ring the bell twice'] },
    { say: ['Get the red, blue and green wires, twist them together, tape the end.'], steps: ['Get the red, blue and green wires', 'Twist them together', 'Tape the end'] },
    { say: ['Okay, you just press the big button and then wait until it beeps, right?'], steps: ['Press the big button', 'Wait until it beeps'] },
    { say: ['Take the next left, then the next right.'], steps: ['Take the next left', 'The next right'] },
    { say: ['When the bell rings, open the oven, take out the tray, put it on the table.'], steps: ['When the bell rings, open the oven', 'Take out the tray', 'Put it on the table'] },
  ],
  'number-lock': [
    { say: ['You can reach me at 555-0199.'], keeps: ['555-0199'] },
    { say: ['Flight BA 2 4 9 boards at gate twenty-two.'], keeps: ['2 4 9', 'gate twenty-two'] },
    { say: ['It costs three hundred and fifty euros a month.'], keeps: ['three hundred and fifty euros'] },
    { say: ['No one knew which one to take.'], keeps: [] },
    { say: ['Bus 42 comes in eight minutes, not ten.'], keeps: ['Bus 42', 'eight minutes', 'ten'] },
  ],
  'say-again': [
    { say: ['Please put the box under the'], asks: 'end', quotes: 'box under the' },
    { say: ['The doctor said you should.'], asks: 'end', quotes: 'said you should' },
    { say: ['Come in, sit down.'], asks: 'none', quotes: 'Come in, sit down' },
    { say: ['because the road was closed.'], asks: 'start', quotes: 'road was closed' },
    { say: ['My flight number is'], asks: 'end', quotes: 'flight number is' },
  ],
  'say-it-right': [
    { say: ['Add 2/3 of the milk and whisk'], spoken: 'Add two thirds of the milk and whisk' },
    { say: ['Take bus 3/4 to the harbour'], spoken: 'Take bus 3 slash 4 to the harbour' },
    { say: ['Call 555-0199 before 5'], spoken: 'Call 555-0199 before 5' },
    { say: ['Roll it to 1/8 inch, then rest 30 mins'], spoken: 'Roll it to one eighth of an inch, then rest 30 minutes' },
    { say: ['Heat 250 ml of milk to 80°C'], spoken: 'Heat 250 milliliters of milk to 80 degrees Celsius' },
  ],
  'question-catcher': [
    { say: ['Sorry, where did you say the toilet was'], open: 1 },
    { say: ['What he did yesterday was really kind.'], open: 0 },
    { say: ['How are things at work', 'Where we live it rains a lot.'], open: 1 },
    { say: ['Do the dishes first.', 'Would anyone like dessert'], open: 1 },
    { say: ["We could go by car, or do you prefer the train"], open: 1 },
  ],
  'turn-lines': [
    { say: ['My sister just had a baby.', 'Oh.', 'It is a girl.'], large: 'It is a girl.' },
    { say: ['Are you cold?', 'Yeah.'], large: 'Yeah.' },
    { say: ['Put it over there.', 'Okay.', '(laughter)'], large: 'Put it over there.' },
    { say: ['Okay.'], large: 'Okay.' },
    { say: ['That was a great film.', 'press single', 'I liked the end best.'], large: 'I liked the end best.' },
  ],
  'catch-up': [
    { say: ['(laughter)', 'Good one.', 'Hmm.'], shown: ['Good one.'] },
    { say: ['Next stop, Central Station.', 'Next stop, Central Station.'], shown: ['Next stop, Central Station.'] },
    { say: ['We have to be there by nine because the doors close right after that and they will not let anybody in once it has started'], maxWords: 14, joined: true },
    { say: ['42.', 'Yes, 42.'], shown: ['42.', 'Yes, 42.'] },
    { say: ['Oh no.', 'Ah.', 'I forgot my keys.'], shown: ['Oh no.', 'I forgot my keys.'] },
  ],
};
