// Makes speech-lib.js: only the parts of Transformers.js that the speech models
// need, instead of the code for hundreds of models. Only to be run again for a
// newer version of the library:
//   mkdir /tmp/lib && cd /tmp/lib && npm init -y
//   npm install @huggingface/transformers@4.4.0 esbuild
//   node <this folder>/build.mjs /tmp/lib
// Then copy node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.* here.
import { createRequire } from 'node:module';
import path from 'node:path';

const folder = path.resolve(process.argv[2]);
const { build } = createRequire(`${folder}/package.json`)('esbuild');
const source = `${folder}/node_modules/@huggingface/transformers/src`;
const entry = `
export { env } from '${source}/env.js';
import '${source}/backends/onnx.js';
export { Tensor } from '${source}/utils/tensor.js';
export { LogitsProcessor, LogitsProcessorList } from '${source}/generation/logits_process.js';
import { PreTrainedModel, MODEL_TYPES, MODEL_TYPE_MAPPING, MODEL_NAME_TO_CLASS_MAPPING, MODEL_CLASS_TO_NAME_MAPPING } from '${source}/models/modeling_utils.js';
import { CohereAsrV2ForConditionalGeneration } from '${source}/models/cohere_asr_v2/modeling_cohere_asr_v2.js';
import { CohereAsrV2Processor } from '${source}/models/cohere_asr_v2/processing_cohere_asr_v2.js';
import { MoonshineForConditionalGeneration } from '${source}/models/moonshine/modeling_moonshine.js';
import { MoonshineProcessor } from '${source}/models/moonshine/processing_moonshine.js';
for (const [name, model, type] of [
  ['CohereAsrV2ForConditionalGeneration', CohereAsrV2ForConditionalGeneration, MODEL_TYPES.Seq2Seq],
  ['MoonshineForConditionalGeneration', MoonshineForConditionalGeneration, MODEL_TYPES.Seq2Seq],
  ['PreTrainedModel', PreTrainedModel, MODEL_TYPES.EncoderOnly],
]) {
  MODEL_TYPE_MAPPING.set(name, type);
  MODEL_NAME_TO_CLASS_MAPPING.set(name, model);
  MODEL_CLASS_TO_NAME_MAPPING.set(model, name);
}
export { PreTrainedModel, CohereAsrV2ForConditionalGeneration, CohereAsrV2Processor, MoonshineForConditionalGeneration, MoonshineProcessor };
`;
await build({
  stdin: { contents: entry, resolveDir: folder },
  outfile: new URL('speech-lib.js', import.meta.url).pathname,
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2022',
  logLevel: 'warning',
  plugins: [{
    name: 'no-node', // parts that only exist outside a browser
    setup(b) {
      b.onResolve({ filter: /^(node:.*|\.\/onnx-node\.js|sharp|onnxruntime-node|fs|path|url)$/ }, ({ path: p }) => ({ path: p, namespace: 'empty' }));
      b.onLoad({ filter: /.*/, namespace: 'empty' }, () => ({ contents: 'module.exports = {};', loader: 'js' }));
    },
  }],
});
