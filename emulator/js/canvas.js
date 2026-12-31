// Drawing normally uses the graphics card. On a few computers, such as virtual
// Macs, that fails without a message and every picture stays empty. This tries
// it once, and lets the processor draw instead where it does not work.
function cardWorks() {
  try {
    const context = new OffscreenCanvas(640, 480).getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, 640, 480);
    return context.getImageData(320, 240, 1, 1).data[0] === 255;
  } catch {
    return false;
  }
}

export const slowDrawing = !cardWorks();

export const drawOn = (canvas) => canvas.getContext('2d', slowDrawing ? { willReadFrequently: true } : undefined);
