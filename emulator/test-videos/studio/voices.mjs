// Speaks every line of the script with Kokoro (Apache 2.0), into <work>/voices.
// node voices.mjs <work folder with node_modules/kokoro-js>
import { createRequire } from 'node:module';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { CLIPS, VOICES } from './script.mjs';

const work = process.argv[2];
writeFileSync(`${work}/script.json`, JSON.stringify(CLIPS)); // for sound.py and render.cjs
const load = createRequire(`${work}/package.json`);
const { env } = load('@huggingface/transformers');
if (existsSync(`${work}/models`)) { env.localModelPath = `${work}/models/`; env.allowRemoteModels = false; }
const { KokoroTTS } = load('kokoro-js');
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
mkdirSync(`${work}/voices`, { recursive: true });
for (const clip of CLIPS) {
  for (const { id, who, say, speed = 1 } of clip.lines ?? []) {
    (await tts.generate(say, { voice: VOICES[who], speed })).save(`${work}/voices/${clip.id}-${id}.wav`);
  }
}
// The crowd: many voices at once, so that no word can be understood.
const CROWD = ['I was there on Monday and the whole place was closed again.', 'She told me the same thing last summer, can you believe it.', 'We should order something before the kitchen closes.', 'My brother moved to the other side of town.', 'It was raining the whole time but we still had fun.', 'They changed the menu and I do not like it at all.', 'He plays every weekend with his friends from school.', 'The new one is much better than the old one.', 'I have been working on it for three weeks now.', 'And then the dog ran away with the whole sandwich.'];
const VOICE_LIST = ['af_alloy', 'am_adam', 'af_nova', 'am_liam', 'bf_lily', 'bm_daniel', 'af_river', 'am_onyx', 'bf_alice', 'bm_lewis'];
for (const [i, text] of CROWD.entries()) (await tts.generate(text, { voice: VOICE_LIST[i], speed: 1.05 })).save(`${work}/voices/crowd-${i}.wav`);
