// One test for each app: folder name -> test. Run one with
//   node emulator/tests/browser-test.cjs --only=folder-name
// t drives the page (see open() in browser-test.cjs). The second argument has
// assert, wait(ms), calm() (a plain grey video), video(ffmpeg picture, ffmpeg
// sound), fakeAi() and photos.
const path = require('path');

// A cup of coffee on a table (photo by Rachel Michetti, public domain).
const COFFEE = `movie=${path.join(__dirname, 'coffee.jpg')},pad=1920:480:640:26:0x806040`;
/** The camera turns to the right by this many pixels; an expression of t. */
const coffee = (turn, seconds) => `${COFFEE},loop=${seconds * 10}:1,setpts=N/10/TB,fps=10,crop=640:480:'640+${turn}':0`;

module.exports = {
  async 'turn-lines'(t, { assert, calm }) {
    await t.load(await calm()); await t.until(t.screen, 'Waiting for someone');
    await t.say('Shall we order?\nYes, the soup please');
    assert.equal(await t.until(t.screen, 'soup'), 'Display: Shall we order? | Yes, the soup please');
    await t.press('single'); // the last line was mine
    assert.equal(await t.until(t.screen, 'Me: '), 'Display: Shall we order? | Me: Yes, the soup please');
    await t.press('double'); await t.until(t.screen, 'order? | Yes, the soup');
    await t.press('long'); await t.until(t.screen, 'Waiting');
    await t.say('Shall we order?\nYes, the soup please\nGood choice, me too'); await t.press('single'); await t.until(t.screen, 'Me: Good');
  },


  async 'catch-up'(t, { assert, wait, calm }) {
    await t.load(await calm()); await t.until(t.screen, 'Waiting for speech');
    await t.say('One two three four five six\nSecond line here now\nThird line\nFourth line');
    assert.equal(await t.until(t.screen, '3 waiting', 1000), 'Display: One two three four five six | 3 waiting');
    await t.shot('app-catch-up-full');
    await wait(1000); assert((await t.screen()).includes('One two')); // stays long enough to read
    await t.until(t.screen, 'Second line here now | 2 waiting', 3000);
    await t.press('single'); await t.until(t.screen, 'Third line | 1 waiting', 500);
    await t.press('double'); await t.until(t.screen, 'Second line', 500);
    await t.until(t.screen, 'Third line', 3000); await t.until(t.screen, 'Fourth line | Up to date', 3000);
    await t.say('A long line that takes a while to read\nB\nC'); await t.press('long');
    await t.until(t.screen, 'C | Up to date', 500);
  },

  async 'link-light'(t, { assert, wait, video }) {
    await t.load(); await t.until(t.screen, 'LIVE | 0 stops');
    await wait(4500); assert((await t.screen()).includes('LIVE')); // no false alarm
    await t.page.click('#play'); // pausing freezes the camera
    await t.until(t.screen, 'STOPPED | Picture 4 s ago | 1 stop', 7000);
    await t.until(t.spoken, 'The picture stopped 4 seconds ago');
    await t.shot('app-link-light-stopped');
    await t.press('long'); await t.until(t.screen, '1 stop, silent');
    await t.page.click('#play'); await t.until(t.screen, 'LIVE');
    await t.press('single'); await t.until(t.spoken, 'working');
    await t.press('double'); await t.until(t.screen, '0 stops');
    // A camera that freezes inside a compressed video: the copies are not exactly the same.
    await t.load(await video('testsrc2=s=640x480:r=10:d=9,noise=alls=10:allf=t,loop=loop=100:size=1:start=40', 'anullsrc=d=19'));
    await t.until(t.screen, 'STOPPED | Picture', 15000); await t.until(t.screen, 'LIVE | 1 stop', 12000);
    // A slow camera: five pictures a second, each sent twice. It is live.
    await t.load(await video('testsrc2=s=640x480:r=5:d=12', 'anullsrc=d=12')); await t.until(t.screen, 'LIVE | 0 stops');
    for (let i = 0; i < 18; i += 1) { await wait(500); assert(!(await t.screen()).includes('STOPPED'), 'a slow camera is not a stopped one'); }
  },

  async 'second-look'(t, { assert, wait, fakeAi, calm }) {
    await t.load(await calm()); await t.until(t.screen, 'Look at one thing');
    await t.press('single'); await t.until(t.screen, 'No API key');
    const questions = await fakeAi();
    questions.answers = ['Tomato soup can', 'A can of tomato soup.', 'Platform 4 sign', 'Platform 7 sign', 'Unsure', 'Red cup'];
    await wait(500); assert.equal(questions.length, 0); // nothing without a press
    await t.press('single'); await t.until(t.screen, 'Tomato soup can | Move a little');
    await t.press('single'); await t.until(t.screen, 'SAME | 1: Tomato');
    assert.equal(questions.length, 2);
    await t.press('double'); await t.until(t.spoken, 'same. First: Tomato');
    await t.press('single'); await t.until(t.screen, 'Platform 4'); await t.press('single'); await t.until(t.screen, 'DIFFERENT');
    await t.shot('app-second-look-different');
    await t.press('single'); await t.until(t.screen, 'Unsure |'); await t.press('single'); await t.until(t.screen, 'UNSURE');
    await t.press('long'); await t.until(t.screen, 'Look at one thing');
    assert.equal(questions.length, 6);
  },

  async 'too-loud'(t, { video }) {
    // 5 s nearly silent, short loud words over silence, steady loud noise, then noise between the two limits.
    const at = (s) => t.page.evaluate((time) => new Promise((r) => { const v = document.getElementById('video'); const i = setInterval(() => { if (v.currentTime > time) { clearInterval(i); r(); } }, 50); }), s);
    const sound = "aevalsrc='sin(2765*t)*if(lt(t,5),0.002,if(lt(t,11),if(lt(mod(t,1),0.6),0.5,0.002),if(lt(t,24),0.5,0.038)))':d=34";
    await t.load(await video('color=0x2b3540:s=640x360:r=10:d=34', sound));
    await t.until(t.screen, 'Listening'); await t.until(t.screen, 'GOOD');
    await t.press('single'); await t.until(t.screen, 'As quiet as spot 1');
    await at(10.5);
    if (!(await t.screen()).includes('GOOD')) throw new Error(`speech with quiet gaps should be GOOD: ${await t.screen()}`);
    await t.until(t.screen, 'TOO LOUD', 6000); await t.until(t.screen, 'Spot 1 was quieter');
    await t.press('long'); await t.until(t.spoken, 'too loud. Try another spot. Spot 1 was quieter');
    await at(16); // only loud noise in the last 4 seconds, so it learns the full loudness
    await t.press('double'); await t.until(t.screen, 'GOOD | Captions should work | Learned');
    await t.until(t.screen, 'Spot 1 was quieter', 5000); // the note goes, the spot stays
    // Jumping starts the app again: the spots are gone, what it learned is not.
    await t.page.evaluate(() => { document.getElementById('video').currentTime = 13; });
    await t.until(t.screen, 'Listening'); await t.until(t.screen, 'GOOD', 6000);
    if ((await t.screen()).includes('Spot')) throw new Error('spots should be forgotten after a restart');
    await t.shot('app-too-loud-learned');
    await t.press('double'); await t.until(t.screen, 'TOO LOUD | Try another spot | Forgot');
    await t.press('single'); await t.until(t.screen, 'As quiet as spot 1', 5000);
    await t.until(t.screen, 'MOVE CLOSER | Sit near the speaker | Quietest so far', 15000);
  },

  async 'bright-side'(t, { assert, wait, video }) {
    // White on the left, then on the right, then everywhere.
    await t.load(await video("color=black:s=640x360:r=10:d=14,drawbox=w=iw/2:h=ih:color=white:t=fill:enable='lt(t,4)',drawbox=x=iw/2:w=iw/2:h=ih:color=white:t=fill:enable='between(t,4,8)',drawbox=w=iw:h=ih:color=white:t=fill:enable='gte(t,8)'", 'anullsrc=d=14'));
    const at = (s) => t.page.evaluate((time) => new Promise((r) => { const v = document.getElementById('video'); const i = setInterval(() => { if (v.currentTime > time) { clearInterval(i); r(); } }, 50); }), s);
    // How much of the light on the display is in its right half (0 to 1), and how much there is.
    const light = () => t.page.evaluate(() => { const { data } = document.getElementById('display').getContext('2d').getImageData(0, 0, 256, 256); let left = 0; let right = 0; for (let i = 0; i < data.length; i += 4) { if ((i / 4) % 256 < 128) left += data[i]; else right += data[i]; } return { right: right / (left + right), all: left + right }; });
    await t.until(t.screen, 'Turn left at the bridge');
    await at(2); assert((await light()).right > 0.95); await t.shot('app-bright-side-right');
    await at(6.5); const small = await light(); assert(small.right < 0.05);
    await t.press('double'); await t.until(t.screen, 'kept here');
    await at(9.5); assert((await light()).right < 0.3); // stays although it is bright
    await t.press('double'); await wait(1500);
    const large = await light(); assert(large.right > 0.3 && large.right < 0.7); assert(large.all > small.all * 1.2);
    await t.press('single'); await t.until(t.screen, 'red door');
    await t.say('Gate 12'); await t.until(t.screen, 'Gate 12');
  },

  async 'shot-check'(t, { video }) {
    const press = async (picture, answer) => { await t.load(await video(picture, 'anullsrc=d=5')); await t.until(t.screen, 'Press to take'); await t.press('single'); await t.until(t.screen, answer); };
    const scene = 'testsrc2=s=640x480:r=5:d=5';
    await press(scene, 'KEEP | Sharp and clear');
    await press(`${scene},gblur=5`, 'RETAKE | Blurred'); await t.shot('app-shot-check-blurred');
    await press(`${scene},gblur=3`, 'RETAKE | Blurred'); // only a little
    // The head moves sideways after two calm seconds. (If all pictures are this soft, the app rightly takes it for a soft camera.)
    await t.load(await video(`${scene},avgblur=21:1:enable='gte(t,2)'`, 'anullsrc=d=5'));
    await t.until(() => t.page.evaluate(() => String(document.getElementById('video').currentTime > 2.5)), 'true');
    await t.press('single'); await t.until(t.screen, 'RETAKE | Blurred');
    await press(`${scene},lutrgb=r=val/8:g=val/8:b=val/8`, 'RETAKE | Too dark');
    await press(`${scene},drawbox=w=iw/2:h=ih:color=white:t=fill`, 'RETAKE | Too bright');
    await t.press('double'); await t.until(t.screen, 'KEEP | Kept anyway');
    await t.press('long'); await t.until(t.screen, '1 good of 1 taken');
  },

  async 'glasses-gym'(t, { assert, wait, calm }) {
    await t.load(await calm()); await t.until(t.screen, 'Squat | Set 1/3 | 8 reps | GO'); await t.shot('app-glasses-gym-go');
    await t.press('single'); await t.until(t.screen, 'Squat | Next: set 2/3 | 8 reps | 1:2'); await t.shot('app-glasses-gym-rest');
    await t.page.click('#restart-app'); await wait(800); await t.until(t.screen, 'Next: set 2/3 | 8 reps | 1:2'); // survives a restart
    await t.press('single'); await t.until(t.screen, 'Set 2/3 | 8 reps | GO');
    await t.press('double'); await t.until(t.screen, 'Next: set 2/3');
    await t.press('long'); await t.until(t.screen, 'Bench press | Set 1/3 | 10 reps | GO');
    // A rest that ends by itself: move its end to two seconds from now.
    await t.press('single'); await t.until(t.screen, 'Next: set 2/3 | 10 reps');
    await t.page.evaluate(() => { const k = 'glasses-emulator:app:glasses-gym:workout'; const w = JSON.parse(localStorage.getItem(k)); w.restEnds = Date.now() + 2500; localStorage.setItem(k, JSON.stringify(w)); });
    await t.page.click('#restart-app'); await t.until(t.screen, 'Set 2/3 | 10 reps | GO'); await t.until(t.spoken, 'Rest is over. Bench press, set 2.');
    await wait(1000); await t.press('long'); await t.press('long'); await t.until(t.screen, 'DONE! | 2/9 sets');
    assert((await t.state()).includes('Running'));
  },
  async 'ask-first'(t, { assert, wait, calm }) {
    await t.load(await calm()); await t.until(t.screen, 'CAMERA OFF | Press to ask | 0 photos');
    await t.press('single'); await t.until(t.screen, 'ASKING'); await t.until(t.spoken, 'I would like to take a photo');
    await wait(1500); await t.say('That is a nice notebook'); await wait(300); assert((await t.screen()).includes('ASKING'));
    await t.say('Sure, go ahead!'); await t.until(t.screen, 'Photo in 3', 12000); await t.shot('app-ask-first-countdown');
    assert((await t.screen()).includes('0 photos')); // the words came before the picture
    await t.until(t.screen, 'PHOTO TAKEN | No = delete it | 1 photo', 5000); await t.shot('app-ask-first-taken');
    await wait(4000); await t.say('No, please delete that'); // speech that comes late
    await t.until(t.screen, 'They said no | 0 photos'); await t.until(t.spoken, 'The photo was deleted');
    await t.press('single'); await t.until(t.screen, 'ASKING'); await t.press('single'); await t.until(t.screen, 'Photo in 2', 5000); await t.press('double');
    await t.until(t.screen, 'Cancelled | 0 photos'); await wait(2500); assert((await t.screen()).includes('0 photos'));
    await t.press('single'); await t.until(t.screen, 'ASKING'); await t.say("I'd rather not");
    await t.until(t.screen, 'They said no | 0 photos'); await t.until(t.spoken, 'No photo was taken');
    await t.press('single'); await t.until(t.screen, 'No answer, no photo | 0 photos', 25000);
    await t.press('single'); await t.until(t.screen, 'ASKING'); await t.press('single'); await t.until(t.screen, '1 photo', 8000);
    await t.press('double'); await t.until(t.screen, 'Last one deleted | 0 photos');
  },


  async 'button-coach'(t, { calm }) {
    await t.load(await calm());
    const kinds = { PRESS: 'single', DOUBLE: 'double', HOLD: 'long' };
    const drill = async (answer) => {
      for (let i = 1; i <= 9; i += 1) {
        const [, wanted] = /Do: \| (\w+)/.exec(await t.until(t.screen, `| ${i} of 9`));
        const got = answer(wanted);
        await t.press(kinds[got]); await t.until(t.screen, got === wanted ? 'Right' : `That was ${got}`);
      }
    };
    let holds = 0;
    // Every DOUBLE comes out as PRESS, and one HOLD as DOUBLE.
    await drill((wanted) => { if (wanted === 'DOUBLE') return 'PRESS'; if (wanted === 'HOLD') { holds += 1; return holds === 1 ? 'DOUBLE' : 'HOLD'; } return wanted; });
    await t.until(t.screen, '5 of 9 | DOUBLE came out as PRESS, 3x | Best: 5');
    await t.shot('app-button-coach-result');
    await t.press('single'); await drill((wanted) => wanted);
    await t.until(t.screen, '9 of 9 | No mistakes | Best: 9');
  },

  async 'still-saver'(t, { assert, wait, video }) {
    const percent = async () => { await t.until(t.screen, 'Skipped'); await wait(2500); return Number(/(\d+)%/.exec(await t.screen())[1]); };
    // Changes 30 times a second. At 10, as fast as the camera, the camera could see each picture twice.
    await t.load(await video('testsrc2=s=640x480:r=30:d=8,hue=b=mod(n*3\\,8)-3', 'anullsrc=d=8'));
    const busy = await percent(); assert(busy < 50, `changing picture: ${busy}%`);
    await t.load(await video('testsrc2=s=640x480:r=1:d=1,trim=end_frame=1,loop=80:1,setpts=N/10/TB,noise=alls=8:allf=t', 'anullsrc=d=8'));
    const still = await percent(); assert(still > 80, `still picture with noise: ${still}%`);
    await t.press('long'); await t.until(t.spoken, 'percent of the pictures were not needed');
    await t.press('single'); await t.until(t.screen, 'Keeps more');
    await t.press('double'); await t.until(t.screen, 'Skipped');
  },

  async 'fit-my-eye'(t, { assert, calm }) {
    await t.load(await calm());
    // Answers after the word has changed, as a person would.
    const answer = async (kind) => { const before = await t.screen(); await t.press(kind); for (let i = 0; i < 40 && await t.screen() === before; i += 1) await t.page.waitForTimeout(25); assert.notEqual(await t.screen(), before); };
    await t.until(async () => String(/^Display: [a-z]+$/.test(await t.screen())), 'true');
    for (const kind of ['single', 'double', 'single']) await answer(kind);
    await t.shot('app-fit-my-eye-left');
    for (const kind of ['double', 'single']) await answer(kind); // places: not top, not left
    for (const kind of ['single', 'single', 'double']) await answer(kind); // sizes: 32 and 24, not 20
    const result = 'You see well: | middle, bottom, right | Smallest text: 24';
    await t.until(t.screen, result);
    await t.page.click('#restart-app'); await t.until(t.screen, result);
    await t.press('long'); await t.until(async () => String(/^Display: [a-z]+$/.test(await t.screen())), 'true');
    for (let i = 0; i < 5; i += 1) await answer('double');
    await t.until(t.screen, 'No place was readable');
    await t.press('long'); await t.until(async () => String((await t.screen()).includes('No place')), 'false');
    for (let i = 0; i < 7; i += 1) await answer('single');
    await answer('double'); await t.until(t.screen, 'middle, top, bottom, left, right | Smallest text: 24');
  },

  async 'word-for-word'(t, { assert, fakeAi, calm }) {
    await t.load(await calm()); await t.until(t.screen, 'Look at a text');
    const questions = await fakeAi();
    const text = 'Museum open daily from 10 to 18, closed on Mondays.\nThe [?] garden stays open until sunset. Dogs must be kept on a lead at all [?] times, and picnics are only allowed near the lake.';
    questions.answers = ['NO TEXT.', text];
    await t.press('single'); await t.until(t.screen, 'No text found');
    await t.press('single'); await t.until(t.screen, 'Page 1/');
    await t.shot('app-word-for-word-page');
    assert(questions[1].messages[0].content[1].text.includes('word for word'));
    const read = [];
    for (let page = 1; ; page += 1) {
      const [, words, count, gaps] = /^Display: (.*) \| Page \d+\/(\d+) \| (.*)$/.exec(await t.until(t.screen, `Page ${page}/`));
      read.push(words); assert.equal(gaps, '2 words unclear');
      if (page === Number(count)) break;
      await t.press('single');
    }
    assert(read.length >= 3); assert.equal(read.join(' '), text.replace('\n', ' ')); // not a word lost
    await t.press('single'); await t.until(t.screen, 'End of the text');
    await t.press('double'); await t.until(t.screen, `Page ${read.length - 1}/`);
    assert.equal(questions.length, 2); // turning pages is free
    await t.press('long'); await t.until(t.screen, 'Look at a text');
  },

  async 'question-catcher'(t, { assert, calm }) {
    await t.load(await calm()); await t.until(t.screen, 'No open question');
    await t.say('The train was late again\nDo you want some tea\nWe had such a nice walk\nSo, what time are you leaving?');
    await t.until(t.screen, 'Do you want some tea | So, what time are you leaving? | +1 more | We had such a nice walk'); await t.shot('app-question-catcher-two');
    await t.press('single'); await t.until(t.screen, 'Display: So, what time are you leaving?');
    await t.press('single'); await t.until(t.screen, 'No open question');
    await t.press('double'); await t.until(t.screen, 'Display: So, what time');
    // None of these is a question, although some start like one.
    await t.press('long'); await t.until(async () => String(await t.screen() === 'Display: No open question'), 'true');
    await t.say('When we get home I will cook\nWhat a lovely garden\nThat is right\nHow nice of you\nI know what you mean\nLast one');
    assert.equal(await t.until(t.screen, 'Last one'), 'Display: No open question | Last one');
    // All of these are, without a question mark.
    await t.say("Where is the car\nHow about pizza tonight\nYou are coming too, right\nCan you hear me\nWho wants coffee\nWhat's your plan");
    await t.until(t.screen, "Where is the car | What's your plan | +5 more");
  },

  async 'say-again'(t, { calm }) {
    await t.load(await calm()); await t.until(t.screen, 'Nothing heard yet');
    await t.press('single'); await t.until(t.spoken, 'Can you say it in other words?');
    await t.say('Then we meet at the station.'); await t.until(t.screen, 'I heard "at the station". What came before that?');
    await t.shot('app-say-again-heard');
    await t.press('single'); await t.until(t.spoken, 'I heard "at the station"');
    await t.press('double'); await t.until(t.screen, 'Did you say: Then we meet at the station?');
    await t.press('double'); await t.until(t.screen, 'I got "Then we meet", and then');
    await t.press('single'); await t.until(t.spoken, 'I got "Then we meet"');
    await t.press('long'); await t.until(t.spoken, 'Could you face me');
    await t.say('Tomorrow'); await t.until(t.screen, 'Heard: Tomorrow | I heard "Tomorrow"');
  },

  async 'number-lock'(t, { calm }) {
    await t.load(await calm()); await t.until(t.screen, 'Numbers will stay here');
    await t.say('The train leaves from platform 4 at 9:15.\nOne of us should buy water\nIt is windy today\nI like this station');
    await t.until(t.screen, 'Display: platform 4 | at 9:15 | I like this station'); // still there three lines later
    await t.shot('app-number-lock-train');
    await t.say('That costs $12.50, or 20 percent less\nWe sit in room B12 for thirty minutes');
    await t.until(t.screen, 'Display: room B12 | for thirty minutes | costs $12.50 | 1 of 6');
    await t.press('single'); await t.press('single'); await t.until(t.screen, 'for thirty minutes | costs $12.50 | or 20 percent | 3 of 6');
    await t.press('double'); await t.until(t.screen, 'for thirty minutes | or 20 percent | platform 4 | 3 of 5');
    await t.say('Platform 4, I said'); await t.until(t.screen, 'Display: Platform 4 | room B12 | for thirty minutes | 1 of 5'); // no double entry
    await t.press('long'); await t.until(t.screen, 'Numbers will stay here');
    await t.press('double'); await t.press('single'); await t.until(t.screen, 'Numbers will stay here');
  },

  async 'aim-assist'(t, { wait, video }) {
    await t.load(await video(coffee('if(lt(t,5),170,if(lt(t,10),-170,0))', 16), 'anullsrc=d=16'));
    await t.page.click('#play');
    const at = async (place, answer) => {
      await t.page.fill('#seek', place); await t.until(t.state, 'Running');
      await t.until(async () => String(/(cup|spoon|bowl|dining table|Nothing)/.test(await t.screen())), 'true', 40000);
      // There is also a spoon and a table: go on to the cup.
      for (let i = 0; i < 10 && !(await t.screen()).includes('cup'); i += 1) { await t.press('single'); await wait(600); }
      await t.until(t.screen, answer, 4000);
    };
    await at('150', 'LEFT | cup'); await t.shot('app-aim-assist-left');
    await t.press('double'); await t.until(t.spoken, 'cup: left');
    await at('450', 'RIGHT | cup'); await at('850', 'HOLD STILL | cup');
  },

  async 'last-seen'(t, { assert, wait, video }) {
    // The cup is on the left for a while, then the camera turns away from it.
    await t.load(await video(coffee('if(lt(t,4),100,640)', 20), 'anullsrc=d=20'));
    await t.until(async () => String(/of \d/.test(await t.screen())), 'true', 40000);
    await t.page.click('#restart'); await t.until(t.state, 'Running'); // the model is loaded now
    await t.until(async () => String(/of \d/.test(await t.screen())), 'true');
    for (let i = 0; i < 10 && !(await t.screen()).includes('cup'); i += 1) { await t.press('single'); await wait(400); }
    await t.until(t.screen, 'cup | in view now | on the left');
    await t.until(t.screen, 'cup | 5 s ago | on the left', 12000); await t.shot('app-last-seen-gone');
    await t.press('double'); await t.until(t.spoken, 'seconds ago, on the left');
    await t.press('long'); await t.until(t.screen, 'Look around'); await wait(1500);
    assert(!(await t.screen()).includes('cup'));
  },

  async 'eye-rest'(t, { assert, wait, calm }) {
    const seconds = async () => Number(/(\d+):(\d\d)/.exec(await t.screen())[2]);
    const isDark = () => t.page.evaluate(() => document.getElementById('display').getContext('2d').getImageData(0, 0, 256, 256).data.every((v, i) => i % 4 === 3 || v === 0));
    await t.load(await calm()); await t.until(t.screen, 'Rest after 20 min | 0 rests');
    for (const name of ['10 min', '5 min', '10 s']) { await t.press('double'); await t.until(t.screen, `after ${name}`); }
    await t.page.click('#restart-app'); await t.until(t.screen, '0:03 | Rest after 10 s'); await t.shot('app-eye-rest-lit');
    await t.press('single'); await wait(200); assert(await isDark());
    await wait(2500); await t.press('single'); await t.until(t.screen, 'Lit for');
    assert(await seconds() <= 4, 'time off must not count');
    await wait(4000); assert(!(await isDark())); // the limit is not reached yet
    await wait(4000); assert(await isDark(), 'should rest by itself after 10 s');
    await t.until(t.screen, '0:00 | Rest after 10 s | 1 rest', 5000);
    await t.press('long'); await t.until(t.screen, '0 rests');
  },

  async 'told-me'(t, { calm }) {
    await t.load(await calm()); await t.until(t.screen, 'Tell me what to do');
    await t.say('First turn off the water, then open the blue valve, after that wait five minutes and finally close the lid and the door.');
    await t.until(t.screen, 'Step 1 of 4 | Turn off the water');
    await t.press('single'); await t.until(t.screen, 'Step 2 of 4 | Open the blue valve'); await t.shot('app-told-me-step');
    await t.press('single'); await t.until(t.screen, 'Step 3 of 4 | Wait five minutes');
    await t.page.click('#restart-app'); await t.until(t.log, '(restarted)'); await t.until(t.screen, 'Step 3 of 4 | Wait five minutes');
    await t.press('double'); await t.until(t.screen, 'Step 2 of 4'); await t.press('single');
    await t.say('You need to call Sam. Next, lock up'); await t.until(t.screen, 'Step 3 of 6');
    for (const step of ['Close the lid and the door', 'Call Sam', 'Lock up', 'All done']) { await t.press('single'); await t.until(t.screen, step); }
    await t.press('long'); await t.until(t.screen, 'Tell me');
    await t.say('Water the plants'); await t.until(t.screen, 'Step 1 of 1 | Water the plants');
  },

  async 'say-it-right'(t, { assert, calm }) {
    await t.load(await calm()); await t.until(t.screen, 'Waiting for a line');
    const cases = {
      '3/4 cup cheese': 'three quarters of a cup cheese',
      'Add 1/2 tsp salt': 'Add half a teaspoon salt',
      '1 1/2 cups flour': 'one and a half cups flour',
      '2 ¼ cups milk': 'two and one quarter cups milk',
      '⅔ cup sugar, 1 tbsp oil': 'two thirds of a cup sugar, 1 tablespoon oil',
      'Bake at 180°C for 20-25 min': 'Bake at 180 degrees Celsius for 20 to 25 minutes',
      'Cut a 2x4 with a 3/8 in drill': 'Cut a 2 by 4 with a three eighths of an inch drill',
      '500 g rice in 1.5 l water': '500 grams rice in 1.5 liters water',
      'Open 24/7': 'Open 24 slash 7',
      'Mix it in 1 bowl': 'Mix it in 1 bowl',
    };
    for (const [written, spoken] of Object.entries(cases)) {
      await t.say(written); await t.until(t.screen, `Display: ${written} |`);
      assert.equal(await t.screen(), `Display: ${written} | ${spoken}`);
      await t.until(t.spoken, spoken); assert(!/\b34\b/.test(await t.spoken()));
    }
    await t.say('3/4 cup cheese'); await t.until(t.spoken, 'three quarters'); await t.shot('app-say-it-right-cup');
    await t.press('double'); await t.until(async () => String(await t.spoken() === 'three quarters of'), 'true'); await t.until(async () => String(await t.spoken() === 'a cup cheese'), 'true');
    await t.press('single'); await t.until(t.spoken, 'three quarters of a cup cheese');
    await t.press('long'); await t.until(t.screen, 'Waiting');
  },
};
