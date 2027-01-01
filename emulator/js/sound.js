// Microphone, speaker (text-to-speech) and the video's own sound.
export const MIC_RATE = 16000;

export function createSound(video) {
  let context = null;
  let ready = null;
  let volume = null;       // what you hear
  let recordOutput = null; // what goes into a recording
  let micInput = null;
  let videoTap = null;     // video sound -> microphone
  let realMic = null;      // { stream, node }
  let source = 'video';
  let muted = false;
  const listeners = new Set();
  let nextMark = 0;

  /** Browsers only allow sound after a click, so call this from one. */
  function unlock() {
    if (!context) {
      context = new AudioContext();
      const videoSound = context.createMediaElementSource(video);
      volume = context.createGain();
      volume.gain.value = muted ? 0 : 1;
      recordOutput = context.createMediaStreamDestination();
      videoTap = context.createGain();
      videoSound.connect(volume).connect(context.destination);
      videoSound.connect(recordOutput);
      videoSound.connect(videoTap);
      ready = context.audioWorklet.addModule(new URL('./mic-worklet.js?v=fa18d77f', import.meta.url)).then(() => {
        micInput = new AudioWorkletNode(context, 'glasses-mic', { numberOfOutputs: 0 });
        micInput.port.onmessage = ({ data }) => { for (const l of [...listeners]) l(data); };
        videoTap.connect(micInput);
      });
      ready.catch(() => {});
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return ready;
  }

  /** 'video' = the glasses hear the video. 'mic' = they hear your microphone. */
  async function setSource(next) {
    await unlock();
    if (next === 'mic' && !realMic) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      realMic = { stream, node: context.createMediaStreamSource(stream) };
      realMic.node.connect(micInput);
    }
    if (next === 'video' && realMic) {
      realMic.node.disconnect();
      for (const track of realMic.stream.getTracks()) track.stop();
      realMic = null;
    }
    videoTap.gain.value = next === 'video' ? 1 : 0;
    source = next;
  }

  async function listen(onPiece) {
    if (!context || context.state !== 'running') throw new Error('The microphone is not ready. Click anywhere on the page first.');
    await ready;
    // The piece being filled now, and any still on their way, can hold sound of the video
    // before. So wait for a mark to come back, and skip the piece after it.
    const mark = nextMark += 1;
    let waiting = true;
    let skipped = false;
    const listener = (data) => {
      if (typeof data === 'number') { if (data === mark) waiting = false; return; }
      if (waiting) return;
      if (skipped) onPiece(data);
      skipped = true;
    };
    listeners.add(listener);
    micInput.port.postMessage(mark);
    return () => listeners.delete(listener);
  }

  async function record(seconds, signal) {
    if (!(seconds >= 1 && seconds <= 30)) throw new Error('microphone.record() needs 1 to 30 seconds');
    const samples = new Int16Array(Math.round(seconds * MIC_RATE));
    let filled = 0;
    let finish;
    const complete = new Promise((resolve) => { finish = resolve; });
    const stop = await listen((piece) => {
      const part = piece.subarray(0, samples.length - filled);
      samples.set(part, filled);
      filled += part.length;
      if (filled === samples.length) finish();
    });
    signal.addEventListener('abort', finish);
    await complete;
    stop();
    return { samples, sampleRate: MIC_RATE };
  }

  // ---- Text-to-speech ----
  let speechOn = true;
  let endSpeech = () => {};

  function stopSpeaking() {
    window.speechSynthesis?.cancel();
    endSpeech();
  }
  function speak(text) {
    stopSpeaking();
    return new Promise((resolve) => {
      // Some browsers never report the end, so do not wait for ever.
      const timer = setTimeout(() => endSpeech(), 2000 + text.length * 100);
      endSpeech = () => { clearTimeout(timer); resolve(); };
      const mine = endSpeech;
      if (!speechOn || !window.speechSynthesis) return;
      const speech = new SpeechSynthesisUtterance(text);
      speech.onend = () => mine();
      speech.onerror = () => mine();
      window.speechSynthesis.speak(speech);
    });
  }

  return {
    unlock,
    setSource,
    get source() { return source; },
    listen,
    record,
    speak,
    stopSpeaking,
    setSpeech(on) { speechOn = on; if (!on) window.speechSynthesis?.cancel(); },
    setMuted(value) { muted = value; if (volume) volume.gain.value = value ? 0 : 1; },
    get recordTracks() { return recordOutput ? recordOutput.stream.getAudioTracks() : []; },
  };
}
