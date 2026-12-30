const QUESTION = 'This is what I see while cooking. What is the most useful thing to tell me now: '
  + 'the next step, a warning, or whether the food looks done?';

export default function (glasses) {
  const { display, camera, button, speaker, ai, log } = glasses;
  let answer = '';
  let busy = false;

  function show(text, color = '#ffffff') {
    display.clear();
    display.textBox(text, 36, 48, 184, 160, { size: 28, color });
    display.show();
  }
  const ready = () => show('Press for cooking help', '#ffe100');

  button.onSingle(async () => {
    if (busy) return;
    busy = true;
    show('Looking…', '#ffe100');
    try {
      answer = await ai.ask(await camera.capture(), QUESTION);
      log('Answer:', answer);
      show(answer);
    } catch (error) {
      answer = '';
      log(error.message);
      show(error.message, '#ff8d85');
    }
    busy = false;
  });

  button.onDouble(() => { if (answer) speaker.speak(answer); });
  button.onLong(() => {
    if (busy) return;
    answer = '';
    speaker.stop();
    ready();
  });

  ready();
}
