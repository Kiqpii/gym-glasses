// One test for each app: folder name -> test. Run one with
//   node emulator/tests/browser-test.cjs --only=folder-name
// t drives the page (see open() in browser-test.cjs). The second argument has
// assert, wait(ms), calm() (a plain grey video), video(ffmpeg picture, ffmpeg
// sound), fakeAi() and photos.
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
    assert.equal(await t.until(t.screen, 'One two'), 'Display: One two three four five six | 3 waiting');
    await t.shot('app-catch-up-full');
    await wait(1000); assert((await t.screen()).includes('One two')); // stays long enough to read
    await t.until(t.screen, 'Second line here now | 2 waiting', 3000);
    await t.press('single'); await t.until(t.screen, 'Third line | 1 waiting', 500);
    await t.press('double'); await t.until(t.screen, 'Second line', 500);
    await t.until(t.screen, 'Third line', 3000); await t.until(t.screen, 'Fourth line | Up to date', 3000);
    await t.say('A long line that takes a while to read\nB\nC'); await t.press('long');
    await t.until(t.screen, 'C | Up to date', 500);
  },

  async 'link-light'(t, { assert, wait }) {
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
    // 5 s nearly silent, then short loud words over silence, then steady noise.
    const sound = "aevalsrc='sin(2765*t)*if(lt(t,5),0.002,if(lt(t,11),if(lt(mod(t,1),0.6),0.5,0.002),0.5))':d=17";
    await t.load(await video('color=0x2b3540:s=640x360:r=10:d=17', sound));
    await t.until(t.screen, 'Listening'); await t.until(t.screen, 'GOOD');
    await t.press('single'); await t.until(t.screen, 'As quiet as spot 1');
    await t.page.evaluate(() => new Promise((r) => { const v = document.getElementById('video'); const i = setInterval(() => { if (v.currentTime > 10.5) { clearInterval(i); r(); } }, 50); }));
    if (!(await t.screen()).includes('GOOD')) throw new Error(`speech with quiet gaps should be GOOD: ${await t.screen()}`);
    await t.until(t.screen, 'TOO LOUD', 6000); await t.until(t.screen, 'Spot 1 was quieter');
    await t.press('long'); await t.until(t.spoken, 'too loud. Try another spot. Spot 1 was quieter');
    await t.press('double'); await t.until(t.screen, 'Try another spot');
    await t.press('single'); await t.until(t.screen, 'As quiet as spot 1');
  },
};
