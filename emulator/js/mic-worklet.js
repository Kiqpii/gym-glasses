// Turns sound into 16 kHz, 16-bit pieces of 0.1 second, as smart glasses send it.
const RATE = 16000;
const PIECE = RATE / 10;

class MicProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / RATE;
    this.sum = 0;
    this.count = 0;
    this.position = 0;
    this.piece = new Int16Array(PIECE);
    this.filled = 0;
    this.port.onmessage = ({ data }) => this.port.postMessage(data); // see listen() in sound.js
  }

  process([input]) {
    for (let i = 0; i < 128; i += 1) {
      let value = 0;
      for (const channel of input) value += (channel[i] ?? 0) / input.length;
      this.sum += value;
      this.count += 1;
      this.position += 1;
      if (this.position < this.step) continue;
      this.position -= this.step;
      const sample = Math.max(-1, Math.min(1, this.sum / this.count));
      this.sum = 0;
      this.count = 0;
      this.piece[this.filled] = Math.round(sample * 32767);
      this.filled += 1;
      if (this.filled === PIECE) {
        this.port.postMessage(this.piece);
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor('glasses-mic', MicProcessor);
