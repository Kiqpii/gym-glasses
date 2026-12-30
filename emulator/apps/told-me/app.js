// "First do this, then that, and finally ..." becomes a list of single steps.
const VERBS = "go|take|turn|walk|run|knock|ring|open|close|shut|press|push|pull|hold|put|add|stir|mix|whisk|pour|cut|chop|slice|dice|peel|cook|boil|fry|bake|roast|heat|preheat|simmer|cool|serve|sprinkle|spread|fold|roll|flip|season|drain|cover|uncover|wait|call|phone|text|ask|tell|bring|get|grab|pick|give|leave|make|check|look|find|follow|cross|pass|keep|stop|start|switch|set|fill|empty|sign|write|read|count|let|let's|let go|remove|screw|unscrew|clean|wash|rinse|wipe|dry|plug|unplug|click|tap|type|enter|exit|select|choose|drop|lock|unlock|lift|lower|place|send|buy|pay|show|drive|ride|don't|do|stay|continue|head|change|throw|test|try|repeat|use|move|slide|attach|connect|disconnect|tighten|loosen|climb|sit|stand|say|see|meet|come|catch|be|remember|insert|print|save|swallow|breathe|bend|stretch|twist|tape|glue|tie|bolt|hang|squeeze|shake|rub|scrub|sweep|mop|vacuum|iron|load|unload|charge|align|measure|mark|draw|scan|swipe|dial|sort|stack|wrap|unwrap|cool down|warm|melt|grate|mash|blend|marinate|garnish|taste|rotate|reach|lean|kneel|jump|swim|hurry|avoid|ignore|return|report|speak|listen|watch|apply|install|restart|reset";
const FILLERS = /(?:^|[,\s]+)(?:u[mh]+|e[rh]+m?|hmm+|you know)\b[,.]*(?=\s|$)/gi;
const PART = '\\s*(?:and\\s+|then\\s+|and then\\s+)?';
// Splits after a sentence, at words such as "then", and at a comma when an
// instruction follows. So "salt, pepper and oil" stays together.
const SPLIT = new RegExp([
  '(?<!\\b(?:mr|mrs|ms|dr|st|no|approx))[.!?;]+\\s+',
  ',?\\s+(?:and then|and after that|and finally|after that|afterwards|(?<!\\b(?:by|until|since|even|back|every now and) )then)\\b,?\\s*',
  ',\\s*(?:next|finally|lastly)\\b(?! to\\b),?\\s*',
  `,${PART}(?=(?:you |just |please |carefully |slowly )*(?:${VERBS})\\b)`,
].join('|'), 'i');
const START = new RegExp(`^(?:(?:okay|ok|so|well|and|now|first(?: of all)?|secondly|thirdly|second(?=,)|third(?=,)|and then|then|next(?! to\\b)|after that|afterwards|finally|lastly|you (?:have to|need to|must|should|want to|can|just|will|gotta)|you'll|you've got to|you(?= (?:${VERBS})\\b))\\b[,\\s]*)+`, 'i');
const END = /(?:,?\s+(?:okay|ok|alright|all right|got it|yeah|(?<=, )right(?=\?)))?[\s,.;!?]*$/i;
// "If the light is red, wait" is one step.
const CONDITION = /^(?:if|when|before|after|once|while|until|unless|as soon as|as long as)\b/i;

function toSteps(text) {
  const parts = text.replace(/\u2019/g, "'").replace(FILLERS, '').trim().split(new RegExp(`(${SPLIT.source})`, 'i'));
  const steps = [];
  for (let i = 0; i < parts.length; i += 2) {
    const part = parts[i].trim().replace(START, '').replace(END, '').trim();
    if (!/[\p{L}\p{N}]/u.test(part)) continue;
    const joint = parts[i - 1] ?? '';
    const before = steps.at(-1);
    if (i && before && /^,/.test(joint.trim()) && CONDITION.test(before) && !before.includes(',')) steps[steps.length - 1] = `${before}, ${part}`;
    else steps.push(part[0].toUpperCase() + part.slice(1));
  }
  return steps;
}

export default async function (glasses) {
  const { display, button, speech, storage } = glasses;
  let { steps, at } = await storage.get('steps', { steps: [], at: 0 });

  const save = () => storage.set('steps', { steps, at });

  function draw() {
    display.clear();
    if (!steps.length) {
      display.textBox('Tell me what to do', 40, 78, 176, 92, { size: 30, color: '#a0a0a0' });
    } else if (at >= steps.length) {
      display.textBox('All done', 40, 76, 176, 64, { size: 40, color: '#53e08a' });
      display.textBox('Hold to forget', 58, 150, 140, 40, { size: 20, color: '#a0a0a0' });
    } else {
      display.textBox(`Step ${at + 1} of ${steps.length}`, 58, 40, 140, 32, { size: 22, color: '#ffd400' });
      display.textBox(steps[at], 30, 76, 196, 104, { size: 32 });
      if (steps.length <= 9) {
        const left = 128 - (steps.length - 1) * 9;
        steps.forEach((_, i) => display.circle(left + i * 18, 200, 5, { color: i < at ? '#53e08a' : i === at ? '#ffd400' : '#707070', fill: true }));
      }
    }
    display.show();
  }

  speech.onText((text) => {
    if (at >= steps.length) { steps = []; at = 0; } // the old ones are done
    steps = [...steps, ...toSteps(text)];
    draw();
    return save();
  });
  button.onSingle(() => { if (at < steps.length) at += 1; draw(); return save(); });
  button.onDouble(() => { at = Math.max(0, at - 1); draw(); return save(); });
  button.onLong(() => { steps = []; at = 0; draw(); return save(); });
  draw();
}
