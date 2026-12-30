// Which speech models are used. They are too big for GitHub, so the browser
// fetches them from Hugging Face, where their makers publish them. `revision`
// is one exact version: nobody can swap the files later.
export const HOST = 'https://huggingface.co/';
export const MODELS = {
  accurate: {
    id: 'onnx-community/cohere-transcribe-2.0-nano-ONNX',
    revision: '772ddbc4c50b683b944afd58dc48e1bbc9040797',
    name: 'Cohere Transcribe 2 Nano',
    dtype: 'q4',
    megabytes: 546,
  },
  // Small and quick, for live listening. English only, and weaker in noise.
  small: {
    id: 'onnx-community/moonshine-base-ONNX',
    revision: 'b1e9b6aae3c3c7298f10c3798393fdf38e8fbbad',
    name: 'Moonshine Base',
    dtype: 'q4',
    megabytes: 101,
    languages: ['en'],
  },
};
export const LANGUAGES = {
  en: 'English', fr: 'French', pl: 'Polish', ar: 'Arabic', de: 'German', es: 'Spanish', it: 'Italian', pt: 'Portuguese',
  nl: 'Dutch', el: 'Greek', ja: 'Japanese', ko: 'Korean', vi: 'Vietnamese', zh: 'Chinese',
};
