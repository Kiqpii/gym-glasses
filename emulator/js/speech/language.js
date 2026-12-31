// A rough guess of the language, only to show it and to warn when an app knows
// only English. The speech model itself needs no such hint.
const COMMON = {
  en: 'the and you is it to of that in we are for this on have what do be can with not',
  fr: 'le la les de des et est un une vous je que pas pour dans ce il nous qui sur avec',
  pl: 'nie to się w na i z jest że do jak co tak ale po już czy za od tym',
  de: 'der die und das ist nicht ich ein zu es sie wir mit den auf für auch wie so sind',
  es: 'el la de que y los se en un por con no una para es las del lo está pero',
  it: 'il di che è la per un non sono le con si una del ma ci anche questo come gli',
  pt: 'o de que e do da em um para não uma os no se na por mais as dos está',
  nl: 'de het een en van ik is dat niet je we op te zijn met voor er maar die ook',
  vi: 'là và của không có cho được một người này đã trong với những các',
};
const SCRIPTS = { ar: /\p{Script=Arabic}/gu, el: /\p{Script=Greek}/gu, ja: /[\p{Script=Hiragana}\p{Script=Katakana}]/gu, ko: /\p{Script=Hangul}/gu, zh: /\p{Script=Han}/gu };

export function guessLanguage(text) {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (!letters) return null;
  for (const [language, script] of Object.entries(SCRIPTS)) if ((text.match(script)?.length ?? 0) > letters * 0.25) return language;
  const words = text.toLowerCase().match(/\p{L}+/gu);
  let best = null;
  let most = 0;
  for (const [language, list] of Object.entries(COMMON)) {
    const known = new Set(list.split(' '));
    const score = words.filter((w) => known.has(w)).length / words.length;
    if (score > most) { most = score; best = language; }
  }
  return most > 0.08 ? best : null;
}
