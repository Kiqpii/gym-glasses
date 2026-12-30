const COLORS = ['#ffffff', '#4dff7c', '#ffe100', '#5cc8ff'];

export default function (glasses) {
  const { display, button, timers, log } = glasses;
  let seconds = 0;
  let presses = 0;
  let color = 0;

  function draw() {
    display.clear();
    display.text('Hello!', 128, 48, { size: 48, align: 'center', color: COLORS[color] });
    display.text(`${seconds} s`, 128, 112, { size: 34, align: 'center' });
    display.text(`Presses: ${presses}`, 128, 164, { size: 28, align: 'center' });
    display.show();
  }

  timers.every(1000, () => { seconds += 1; draw(); });
  button.onSingle(() => { presses += 1; draw(); });
  button.onDouble(() => { presses = 0; draw(); });
  button.onLong(() => { color = (color + 1) % COLORS.length; draw(); });

  log('Hello started');
  draw();
}
