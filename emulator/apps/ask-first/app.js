// No photo without a spoken warning and time to say no.
const ANNOUNCEMENT = 'I would like to take a photo. Please say no if you do not want that.';
const REFUSAL = /\b(no|nope|stop|don'?t|do not|rather not)\b/i;

export default function (glasses) {
  const { display, button, camera, speaker, speech, timers } = glasses;
  let photos = [];
  let asking = 0; // the number of the current announcement, 0 if none
  let announcements = 0;

  function draw(title, color, detail = '') {
    display.clear();
    display.textBox(title, 32, 60, 192, 80, { size: 38, color });
    display.textBox(detail, 40, 142, 176, 32, { size: 22 });
    display.textBox(photos.length === 1 ? '1 photo' : `${photos.length} photos`, 64, 180, 128, 30, { size: 20, color: '#a0a0a0' });
    display.show();
  }
  const idle = (detail = 'Press to ask') => draw('CAMERA OFF', '#53e08a', detail);

  async function ask() {
    announcements += 1;
    const me = announcements;
    const cancelled = () => asking !== me;
    asking = me;
    draw('ASKING', '#ffd400', 'Press to cancel');
    // Without a working voice the words take no time, but people still need it.
    await Promise.all([speaker.speak(ANNOUNCEMENT), timers.wait(2000)]);
    for (const left of [3, 2, 1]) {
      if (cancelled()) return;
      draw(`Photo in ${left}`, '#ff5a4d', 'Press to cancel');
      await timers.wait(1000);
    }
    if (cancelled()) return;
    try {
      const photo = await camera.capture();
      if (cancelled()) return;
      photos.push(photo);
      asking = 0;
      idle('Photo taken');
      speaker.speak('Photo taken. Thank you.');
    } catch (error) {
      asking = 0;
      idle(error.message);
    }
  }

  function cancel(reason) {
    asking = 0;
    speaker.stop();
    idle(reason);
    speaker.speak('No photo was taken.');
  }

  button.onSingle(() => (asking ? cancel('Cancelled') : ask()));
  speech.onText((text) => { if (asking && REFUSAL.test(text)) cancel('They said no'); });
  button.onDouble(() => { if (!asking) idle(photos.pop() ? 'Last one deleted' : 'No photos'); });
  button.onLong(() => { if (!asking) { photos = []; idle('All deleted'); } });
  idle();
}
