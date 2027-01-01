import { ObjectDetector } from '../vendor/mediapipe/vision_bundle.mjs';

const folder = new URL('../vendor/mediapipe/', import.meta.url).href;
let detector = null;

async function load() {
  // Only once: a browser allows few of these at a time.
  if (!new OffscreenCanvas(1, 1).getContext('webgl2')) throw new Error('it needs graphics (WebGL), which do not work in this browser');
  const files = {
    wasmLoaderPath: `${folder}vision_wasm_module_internal.js`,
    wasmBinaryPath: `${folder}vision_wasm_module_internal.wasm`,
  };
  return ObjectDetector.createFromOptions(files, {
    baseOptions: { modelAssetPath: `${folder}efficientdet_lite0.tflite`, delegate: 'CPU' },
    runningMode: 'IMAGE',
    scoreThreshold: 0.35,
    maxResults: 10,
  });
}

self.onmessage = async ({ data: { id, bitmap } }) => {
  try {
    detector ??= load();
    const { width, height } = bitmap;
    const { detections } = (await detector).detect(bitmap);
    const objects = detections.map(({ categories: [best], boundingBox: box }) => ({
      label: best.categoryName,
      score: best.score,
      x: box.originX / width,
      y: box.originY / height,
      width: box.width / width,
      height: box.height / height,
    })).sort((a, b) => b.score - a.score);
    self.postMessage({ id, objects });
  } catch (error) {
    detector = null;
    self.postMessage({ id, error: `Object detection failed: ${error.message ?? error}` });
  } finally {
    bitmap.close();
  }
};
