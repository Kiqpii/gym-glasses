// "First do this, then that, and finally ..." becomes a list of single steps.
// Small talk around the instructions is left out, and "no sorry, the second
// left" changes the step before it.
const any = (list) => `(?:${list.trim().replace(/ /g, '|')})`;

// Words that start an instruction wherever they stand after a comma.
const SURE = any("go take turn walk run knock ring open close shut press push pull hold put add stir mix whisk pour cut chop peel boil bake heat preheat simmer serve sprinkle spread flip drain uncover wait call ask tell bring get grab pick give leave make check look find follow cross pass keep stop start switch set fill empty write read count let let's remove unscrew wash rinse wipe plug unplug click tap enter exit select choose drop lock unlock lift lower send buy pay ride don't do stay continue head throw try repeat use move slide attach connect disconnect tighten loosen climb sit stand say see meet come be remember insert print save swallow breathe stretch twist hang shake rub scrub sweep unload align draw swipe dial unwrap melt grate mash blend marinate garnish rotate reach lean kneel jump swim hurry avoid ignore return speak listen apply install restart reset never always collect download upload replace crack soak cancel confirm mind crush log zoom hop nip beat thaw reheat lay arrange deliver reply inhale exhale squat scroll dissolve submit register");
// These are also names of things ("bread, tape and an iron"), or describe them:
// they need an object behind them.
const MAYBE = any("hand stick cook slice dice roast fry cool fold roll season cover sign clean dry type place show drive change test catch tie squeeze vacuum load charge measure mark scan sort stack wrap warm taste report watch bend step feed share point pop rest strain work play finish pause lie shop have");
// These even need "the" or "it": "salt and oil on the way" is a list.
const THING = any("tape glue bolt screw mop iron book order post mail email water top line button salt butter oil brush comb train park phone text rake copy");
const NUMBER = any('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred half');
const THE = `(?:${any("the a an your my his her their our it them this that these those some any all both each every everything me him us")})\\b`;
const OBJECT = `(?:${THE}|${any("to at for on in into out off up down over under with until till left right back past around through straight here there again well gently slowly by from ask")}|${NUMBER}|\\d+)\\b`;
const VERB = `(?:${SURE}\\b(?!['-]|\\s+(?:is|are|was)\\b)|${MAYBE}\\s+${OBJECT}|${THING}\\s+${THE})`;
const POLITE = `(?:(?:can|could|would|will) you|i (?:need|want) you to|i'd like you to|you(?:'ll| will)? (?:(?:just|also|only|really|probably) )?(?:have to|need to|(?:must|should|can|will)(?! not)|want to|just|gotta|wanna|might want to)|you'll|you've got to|you(?:'re| are) (?:going to|gonna)|you(?! don't)(?= ${VERB}))`;
const LEAD = `(?:${POLITE}|please|just|also|carefully|slowly|gently|quickly|kindly|simply|maybe|now|only)`;
const INSTRUCTION = `(?:${LEAD}\\s+)*${VERB}`;

// "Deglaze the pan": an unknown word before "the" or "it" is probably a verb,
// unless it is one of these or ends like a noun, an adverb or a past tense.
const NO_VERB = any("i you he she it we they this that these those the a an my your our their his her there here what who where when why how which whose is are was were has have had does did can could would will shall should may might not no yes yeah perhaps even only half all both some any every each at on in with for from of to as but or and so if got gets went said told thanks thank about around almost nearly over under behind still already today tomorrow yesterday tonight like love hate wish hope think guess bet mean saw heard took gave made came because since though than sorry good nice great lovely such quite know knew hey hi hello poor during without inside outside against between among beyond despite maybe past across through along above below beside near towards toward until till unless while onto into off out up down via per plus including again next first second third last");
const NEW_VERB = `(?!${NO_VERB}\\b)(?!\\w+(?:ed|ing|ly|[^s]s)\\b)[a-z]{2,}`;
const UNKNOWN = new RegExp(`^${NEW_VERB} (?:the|your|it|them|a|an|these|those|this|some|all|both|out|up|down|off|back|away|onto|into|through|in (?:to|with))\\b`, 'i');
const NEXT = `(?:${INSTRUCTION}|${NEW_VERB} (?:the|your|my|it|them|these|those)\\b)`; // may start a new step
const PLACE = "(?:(?:on|to) (?:your|the) (?:left|right)|straight ahead|next to|opposite|across from|in front of|at the end of|on the corner|on the \\w+ floor)\\b";

const FILLERS = /(?:^|[,\s]+)(?:uh[- ]huh|mm+[- ]?hm+|u[mh]+|e[rh]+m?|hmm+|you know)\b[,.]*(?=\s|$)/gi;
// "Step one," and "2."
const LABEL_INSIDE = new RegExp(`\\s+(?:step|number)\\s+(?:${NUMBER}|\\d+)\\s+(?=${INSTRUCTION})`, 'gi');
const LABELS = new RegExp(`(?:(?<=^|[.,;:!?]\\s+|\\b(?:and|then)\\s+)(?:step|number)\\s+(?:${NUMBER}|\\d+)\\b[,.:]?|(?<=^|[.,;:!?]\\s+)\\d{1,2}[.)])\\s+(?=[a-z])`, 'gi');
// "by Thursday I need you to finish it": the polite words can stand in the middle.
const POLITE_INSIDE = new RegExp(`^((?:at|on|in|by|before|after|every|when|if|once)\\s[^,]{2,40}?,?)\\s+${POLITE}\\s+(?=${INSTRUCTION})`, 'i');
// Splits after a sentence, at words such as "then", and at "," "and" or "so"
// when an instruction follows. So "salt, pepper and oil" stays together.
const SPLIT = new RegExp(`(${[
  '(?<!\\b(?:mr|mrs|ms|dr|st|no|approx))[.!?;]+\\s+',
  ',?\\s+(?:(?:and|but) then|and after that|and finally|after that|afterwards|(?<!\\b(?:by|until|since|even|back|every now and) )then)\\b,?\\s*',
  ',\\s*(?:next|finally|lastly)\\b(?! (?:to|left|right)\\b),?\\s*',
  `,\\s*(?:(?:and then|and|then|but|so)\\s+)?(?=${NEXT})`,
  ',?\\s+(?:and|but|so)\\s+(?=(?:if|when|once|unless|as soon as)\\b)',
  // "sign it" and "cut them" belong to the instruction before.
  `(?<=\\S+\\s+\\S+)(?<!(?:^|,\\s*|\\b(?:and|to|you|please|just|\\w+ly)\\s+)${SURE}|\\bto)\\s+(?:and|so|but)\\s+(?=${NEXT})(?!\\S+\\s+(?:it|them|him|her|that)\\b)`,
  ",?\\s+and\\s+(?=(?:it's|it is|it'll be|you'll see)\\b)",
  `(?:,|,?\\s+and)\\s+(?=(?:the|your|my) (?:\\S+ ){1,3}(?:is|are|will be) [^,.]*${PLACE})`,
].join('|')})`, 'i');
// "Take the first right, no sorry, the second right". A lone "sorry" is weaker:
// it may just be polite.
const CORRECTION = new RegExp(`[\\s,.;!?-]*(?:\\b(?:(?:oh|wait|actually|sorry)[, ]+)*(?:no[, ]+(?:wait|sorry|actually|i mean|hang on|make that)|(?<=,\\s*)no(?=,)|(?:actually|sorry|wait)[, ]+no|i mean|i meant|make (?:it|that)(?=\\s+(?:${NUMBER}\\b|\\d|(?:mon|tues|wednes|thurs|fri|satur|sun)day))|make that|scratch that|forget that|(?<=\\S[,.\\s]+)sorry|(?<=\\S,\\s*)(?:actually|or rather))\\b[\\s,.]*)+`, 'gi');

const START = new RegExp(`^(?:(?:okay|ok|so|well|and|but|oh|yeah|yes|right(?=,)|alright|all right|hey|hi|anyway|honestly|basically|actually|obviously|look(?=,)|listen(?=,)|now|just|please|also|plus|maybe|first of all|first(?! (?:left|right|floor|door|street|exit|aisle|aid|thing|one)\\b)|firstly|secondly|thirdly|second(?=,)|third(?=,)|then|next(?! (?:to|left|right)\\b)|after that|afterwards|finally|lastly|(?:what (?:i'd|i would|you) (?:do|want to do|need to do)|all you (?:need|have|want|'ve got) to do|the (?:first|next|last|best|only|main) thing(?: (?:to do|you do))?) is(?: to)?|${POLITE})(?![\\w'])[,\\s]*)+`, 'i');
const END = /(?:,?\s+(?:okay|ok|alright|all right|got it|yeah|please|thanks|thank you|will you|if you can|and|(?<!\b(?:by|until|since|before)\s+)then|so|but|or|(?<=, )right(?=\?)))*[\s,.;!?]*$/i;
// "If the light is red, wait" is one step.
const CONDITION = /^(?:if|when|before|after|once|while|until|unless|as soon as|as long as|every time|whatever|whenever|wherever)\b/i;

// What is an instruction, and what is chat?
const ENGLISH = /\b(?:the|and|you|your|it|it's|to|my|please|they|she|this|that|have|had|how|yeah|yes|no|hi|hello|hey|thanks|thank|love|nice|good|great|lovely|sorry|i|i'm|i'll|he|what|where|when|does|did|don't|could|would|should|there|from|with|for|about|been|give|because)\b/i;
// These leave no doubt: other languages do not have them.
const SURELY_ENGLISH = /\b(?:the|and|you|your|it's|please|they|this|that|with|what|where|don't|because|there|would|should)\b/i;
const CHAT = /^(?:(?:do|don't|have|be) (?:you|i|we|they)\b|don't (?:know|think|worry|mention|mind)\b|let me (?!know\b)|let's (?:see|say)\b|see you\b|take care$|come on$|mind you\b|never mind|(?:hang|hold) on\b|look at (?:that|you|him|her)\b|have (?:fun|an? (?:nice|good|great|lovely|safe))\b|tell me about it|keep the change|get well|give me an? (?:minute|second|sec|moment|break)|keep it up|take your time|run that by|say (?:what|that|it)? ?(?:again|you like)|say no more|never (?:said|saw|heard|had|been|thought)\b|always (?:said|was|been|had|wanted)\b)/i;
const DIRECTION = /^(?!(?:i|we|he|she|they|my|our|his|her)\b)(?!.*\b(?:was|were|had|did)\b).*(?:\b(?:on|to) (?:your|the) (?:left|right)\b|\b(?:left|right|straight ahead|straight on)$|\b(?:next to|opposite|across from|at the end of|on the corner|on the \w+ floor)\b|^(?:it's|it is|it'll be) the (?:first|second|third|fourth|fifth|next|last)\b)|^(?:straight|left|right|past|up|down|through|across) (?:on|ahead|at|the|after|over)\b/i;
const AMOUNT = new RegExp(`^(?:${NUMBER}|\\d+)(?: more)? (?:sets?|reps?|rounds?|laps?|times)\\b`, 'i');
// "You mustn't get it wet", "No need to knock"
const FORBIDDEN = new RegExp(`^(?:you (?:mustn't|can't|cannot|shouldn't|needn't|(?:must|should) not) ${VERB}|you don't (?:need|have) to\\b|no (?:need to|\\w+ing)\\b)`, 'i');
const LOOSE = new RegExp(`^(?:${LEAD}\\s+)*(?:${SURE}|${MAYBE}|${THING})\\b(?!['-]|\\s+(?:is|are|was|were|has|had)\\b)`, 'i');
// "At the lights turn left"
const PLACED = new RegExp(`^(?:at|on|in|with|from|by|for|using|to|every|twice|once)\\s(?!.*\\b(?:i|we|he|she|they|was|were)\\b).*?(?:${INSTRUCTION}|\\s${NEW_VERB} (?:them|your|it(?: (?:dry|up|down|in|on|off|out|to|with|for|until|and)\\b|$)))`, 'i');

function isInstruction(step) {
  if (CHAT.test(step)) return false;
  if (CONDITION.test(step)) {
    const main = step.match(/,\s*(.+)$/)?.[1].replace(START, '');
    return main ? isInstruction(main) : new RegExp(`^(?!.*\\b(?:i|we|he|she|they) ).*\\s${INSTRUCTION}`, 'i').test(step);
  }
  return [LOOSE, FORBIDDEN, DIRECTION, AMOUNT, PLACED, UNKNOWN].some((rule) => rule.test(step));
}

const LAST_AND = new RegExp(`\\s+and\\s+(?=${INSTRUCTION})(?!.*\\sand\\s)`, 'i');
// "Would you mind closing the door?" is "Close the door".
const MIND = /\b(?:would|do) you mind (?:please |just )*(\w+)ing\b/gi;
const base = (_, stem) => [stem, `${stem}e`, stem.slice(0, -1)].find((verb) => LOOSE.test(verb)) ?? stem;

const capital = (text) => text && text[0].toUpperCase() + text.slice(1);
const KINDS = [
  new RegExp(`\\b(?:${NUMBER}(?:[ -]${NUMBER})*|\\d[\\d.:,]*)(?![\\w])`, 'gi'),
  /\b(?:left|right|straight(?: on| ahead)?)\b/gi,
  /\b(?:first|second|third|fourth|fifth|sixth|next|last)\b/gi,
  /\b(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|tonight\b/gi,
];

/** "Take the first right" + "the second right" = "Take the second right". Null if it does not fit. */
function mend(step, better) {
  const words = better.split(' ');
  const last = (word) => [...step.matchAll(new RegExp(`(?<![\\w'])${word.replace(/[^\w']/g, '\\$&')}(?![\\w'])`, 'gi'))].at(-1);
  for (const kind of KINDS) {
    const old = [...step.matchAll(kind)].at(-1);
    const now = better.match(kind)?.[0];
    if (old && now && better.toLowerCase().startsWith(now.toLowerCase())) {
      const rest = better.length > now.length ? '' : step.slice(old.index + old[0].length);
      return step.slice(0, old.index) + better + rest;
    }
  }
  // "at Victoria" + "Pimlico"
  if (words.length === 1 && /\b(?:at|in|to|on|for|with|by) \S+$/i.test(step)) return step.replace(/\S+$/, better);
  const from = last(words[0]);
  const until = last(words.at(-1));
  if (from) return step.slice(0, from.index) + better + (until && until.index > from.index ? step.slice(until.index + until[0].length) : '');
  return until ? step.slice(0, until.index) + better + step.slice(until.index + until[0].length) : null;
}

const MOVING = /^(?:go|turn|take|walk|head|keep|continue|cross|follow)$/i;
const verbOf = (step) => step.replace(/^(?:don't|do not|never|always)\s+/i, '').split(/[\s,]/)[0].toLowerCase();
const sameAction = (a, b) => verbOf(a) === verbOf(b) || (MOVING.test(verbOf(a)) && MOVING.test(verbOf(b)));

/**
 * Adds the instructions in a text to a list of steps. Steps before "done" stay as they are.
 * In a language it does not know, everything becomes a step. spokeEnglish: the talk just before was English.
 */
function addSteps(old, done, text, spokeEnglish) {
  const steps = [...old];
  const tidy = text.replace(/\u2019/g, "'").replace(FILLERS, '').trim().replace(MIND, base)
    .replace(LABEL_INSIDE, '. ').replace(LABELS, '');
  const isEnglish = spokeEnglish || ENGLISH.test(tidy);
  tidy.split(CORRECTION).forEach((piece, nth) => {
    const parts = piece.trim().split(SPLIT);
    let listed = 0; // steps so far in this sentence
    let open = ''; // "If the light is red": the instruction still has to come
    for (let i = 0; i < parts.length; i += 2) {
      const raw = parts[i].replace(END, '').trim();
      const part = open ? `${open}${/^,/.test(parts[i - 1]) ? ', ' : parts[i - 1]}${raw}` : raw.replace(START, '').replace(POLITE_INSIDE, '$1 ');
      open = '';
      if (!/[\p{L}\p{N}]/u.test(part)) continue;
      if (CONDITION.test(part) && !part.includes(',') && parts[i + 1] && !/[.!?;]/.test(parts[i + 1])) { open = part; continue; }
      // "Do this, do that and sign it": the last "and" of a list is a new step too.
      const inList = listed && /^,/.test(parts[i - 1]) && !/^,/.test(parts[i + 1] ?? '') && !CONDITION.test(part);
      const [first, final] = inList ? part.split(LAST_AND) : [part];
      const step = capital(first);
      const wanted = !isEnglish || isInstruction(part);
      const before = nth && i === 0 && steps.length > done ? steps.at(-1) : null;
      if (before && !(wanted && LOOSE.test(part))) {
        const mended = mend(before, part);
        if (mended) steps[steps.length - 1] = mended;
        else if (steps.length > old.length) steps[steps.length - 1] = `${before}, no, ${part}`;
      } else if (before && sameAction(before, step)) steps[steps.length - 1] = step;
      else if (wanted) steps.push(step);
      if (final) steps.push(capital(final));
      listed = /[.!?;]/.test(parts[i + 1] ?? '') ? 0 : listed + Number(wanted);
    }
  });
  return steps;
}

export default async function (glasses) {
  const { display, button, speech, storage } = glasses;
  let { steps, at } = await storage.get('steps', { steps: [], at: 0 });

  let recent = []; // the last lines, to know the language of short ones

  const save = () => storage.set('steps', { steps, at });

  function draw() {
    display.clear();
    if (!steps.length) {
      display.textBox('Tell me what to do', 40, 78, 176, 92, { size: 30, color: '#a0a0a0' });
    } else if (at >= steps.length) {
      display.textBox('All done', 40, 76, 176, 64, { size: 40, color: '#53e08a' });
      display.textBox('Hold to forget', 58, 150, 140, 40, { size: 20, color: '#a0a0a0' });
    } else {
      display.textBox(`Step ${at + 1} of ${steps.length}`, 36, 48, 184, 28, { size: 22, color: '#ffd400' });
      display.textBox(steps[at], 36, 78, 184, 108, { size: 32 });
      if (steps.length <= 9) {
        const left = 128 - (steps.length - 1) * 9;
        steps.forEach((_, i) => display.circle(left + i * 18, 200, 5, { color: i < at ? '#53e08a' : i === at ? '#ffd400' : '#707070', fill: true }));
      }
    }
    display.show();
  }

  speech.onText((text) => {
    if (at >= steps.length) { steps = []; at = 0; } // the old ones are done
    steps = addSteps(steps, at, text, recent.some((line) => SURELY_ENGLISH.test(line)));
    recent = [...recent, text].slice(-6);
    draw();
    return save();
  });
  button.onSingle(() => { if (at < steps.length) at += 1; draw(); return save(); });
  button.onDouble(() => { at = Math.max(0, at - 1); draw(); return save(); });
  button.onLong(() => { steps = []; at = 0; draw(); return save(); });
  draw();
}
