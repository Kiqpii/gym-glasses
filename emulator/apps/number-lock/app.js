// Holds on to numbers, each with the words around it that give it meaning.
const word = (list) => new RegExp(`^(?:${list.trim().replace(/ /g, '|')})$`, 'i');

const DIGITS = /^\+?\d{1,6}$/; // a piece of a long number, such as 482 913
const NUMBER = /^[+$\u20ac\u00a3]?[a-z]{0,2}\d+(?:[.:,/-]\d+)*(?:[a-z]{1,2}|%|\u00b0[cf]?)?[$\u20ac\u00a3]?$/i; // 9:15, 12.50, B12, 3rd, 20%
const CODE = /^(?=.*\d)[a-z0-9]+(?:-[a-z0-9]+)*$/i; // X7K2, 9h15, 555-0142
const MIXED = /^(?=.*\d)(?=.*[A-Z])[A-Z0-9]{2,4}$/;
const SMALL = 'zero|nil|oh|one|two|three|four|five|six|seven|eight|nine';
const LARGE = 'ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|dozen';
const SPELLED = new RegExp(`^(?:${SMALL}|${LARGE}|double|triple)(?:-(?:${SMALL}))?$`, 'i');
const LARGE_WORD = new RegExp(`^(?:${LARGE})(?:-|$)`, 'i');
const ZERO = word('oh o zero double triple');
const ORDINAL = /^(?:(?:twenty|thirty)[- ]?)?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|thirtieth|\d+(?:st|nd|rd|th))$/i;
const ORDINAL_AFTER = word('floor street avenue exit door left right aisle row stop platform');
const MONTH = word('january february march april may june july august september october november december jan feb mar apr jun jul aug sept? oct nov dec');

// "Platform four" matters; "one of them" does not.
const PLACE = word('platform gate room floor line bus train tram track table seat number exit terminal aisle page code flight row desk step stop bay lane level unit apartment flat locker ward zone junction route chapter section question exercise problem paragraph extension pin password passcode postcode zip press dial order ticket size channel mark minus negative');
const LABEL = word("at until till before after by in costs? for around about to from past");
const LOOSE_LABEL = word('in for about to from past'); // "in two bags" is not worth keeping
const UNIT = word("knots? deer bar psi grit leaves lives life wolves knives loaves shelves minutes? mins? hours? hrs? seconds secs days? weeks? months? years? euros? dollars? bucks? pounds? quid pence cents? percent people am pm a\\.m p\\.m o'?clock meters? metres? miles? kilometers? kilometres? km kms kg kilos? kilograms? lbs? ounces? oz grams? g milliliters? millilitres? ml liters? litres? pints? cups? tablespoons? teaspoons? tbsp tsp inch inches feet foot ft yards? stone degrees left right street avenue floor times pieces star tablets? pills? drops? sets? reps? rounds? laps? each centimeters? centimetres? cm millimeters? millimetres? mm gigabytes? gigs? gb megabytes? terabytes? tb watts? volts? calories spoons? spoonfuls? handfuls? fish sheep men women mice teeth slices? bottles? packets? boxes bags? pages? nights? guests? persons? kids? children chairs? steps floors? stops? blocks? points? degrees tickets? copies units? eggs? attempts? tries chapters? litre hands \u20ac \\$ \u00a3 % \u00b0c?");
// "40 questions", "208 members": what is counted, unless it is a verb
const COUNTED = /^(?!(?:is|was|has|does|this|plus|as|us|its|yes|costs|leaves|comes|starts|goes|closes|opens|ends|gets|arrives|means|works|needs|takes|perhaps|always|sometimes|departs|makes|says|looks|sounds|seems|feels|runs|departs|begins|finishes|unless|across|towards|besides|does|its|his|thus|lies|ties|hers|ours|yours|theirs)$)[a-z]{2,}(?:-[a-z]+)*[^s'\W]s$/;
const MODIFIER = /^(?!(?:and|or|for|from|to|the|with|but|not|by|per|if|when|then|that|this|was|were|are|has|had|have|will|can|did|its|his|her|our|your|their|my|who|which|as|at|in|on|of|off|out|up|down|left|right|more|less|minus|plus|times|past|till|until|before|after|because|unless|until|please|today|tomorrow|now|again|too|also|all|each|every|some|any|how|what|where|why|you|we|they|she|there|here|so|just|only|even)$)[a-z]{3,}$/;
const VAGUE = word('seconds? secs minutes? days? times people left right each star pieces'); // after "one"
// "5 dollars 40", "2 hours and 15 minutes", "6 foot 2", "3 sets of 12"
const PAIRS = [['euros? dollars? pounds? quid bucks?', 'cents? pence p'], ['hours? hrs?', 'minutes? mins?'], ['feet foot ft', 'inch inches'], ['pounds? lbs?', 'ounces? oz'], ['minutes? mins?', 'seconds? secs?']].map((pair) => pair.map(word));
const SETS = word('sets? rounds?');
const PERSON = word('he she they son daughter brother sister kids? child children boys? girls? twins? nephews? nieces? cousins? grandson granddaughter grandchildren dog cat puppy baby');
const NO_MEANING = /^(?:is|are|was|were|be|the|a|an|uh|um|er|and|of|to|that|this|it|not|no|like|about|said|on|with|i|you|he|she|we|they|do|can|just|so|from|sorry|actually|mean|then|only|paid|than|my|your|his|her|our|their|.+'(?:s|re|ll|ve|d|m))$/i;
// Numbers that mean something else.
const IDIOM = /\b(?:a (?:hundred|thousand|million) (?:excuses|reasons|things|questions|ideas|thanks|apologies)|(?:look after|looking after) number one|forty winks|three cheers|two threes|the (?!code|number|platform|gate|room|page|row|level|floor|chapter|part|step|line|terminal)[a-z]+ one(?=[.,!?;]|$)|no two [a-z]+|a thousand and one (?!\d)[a-z]+|two ways about|eyes for one|at one point|one foot (?:in|out)|one step (?:forward|back) and two steps (?:forward|back)|nineteen to the dozen|an? (?!hundred|thousand|million)[a-z]+ one(?! (?:hundred|thousand))|a hundred and one (?:things|reasons|ways)|(?:that|this|the|which|another|other) one(?! (?:hundred|thousand|euro|dollar|pound|point))|two heads are better|two peas in a pod|two sides (?:to|of) (?:every|the same)|two wrongs|(?:it )?takes two|two'?s company|three'?s a crowd|second to none|third time lucky|at sixes|six feet under|seventh heaven|(?:on|behind the) eight ball|the eleventh hour|a stitch in time saves nine|nine lives|ten a penny|a dime a dozen|(?:all|on) four(?:s|\b)|four corners of|the seven seas|seven year itch|one of those days|one for all|one thing (?:led|leads) to another|(?:talk|talking) nineteen to the dozen|a picture is worth a thousand words|a thousand (?:words|pardons)|(?:give|gave|giving) (?:it )?(?:a |one )?(?:hundred|110|100|hundred and ten) percent|a hundred percent|(?:100|hundred) percent (?:sure|right|agree|certain)|two (?:shakes|ticks|steps ahead)|in two (?:shakes|ticks)|one in a million|(?:feel|feels|feeling|look|looks|looking) like a million (?:dollars|bucks)|million dollar question|five o'clock shadow|nine to five job|zero tolerance|zero chance|(?:put|putting) two and two together|plus one|24\/7|catch[- ]22|(?:in |of )?two minds|(?:a|one in a|thanks a) million(?! (?:pounds|dollars|euros|people))|a (?:hundred|thousand|million) times|two cents|six of one and half a dozen of the other|(?:back to )?square one|ten out of ten|nine times out of ten|fifty[- ]fifty|cloud nine|sixes and sevens|(?:kill |killing )?two birds with one stone|high five|give me five|take five|two of a kind|number one fan|a second|not for one (?:second|minute|moment)|(?<!\bfor )one (?:second|minute|moment|day|thing|sec)|day one|once or twice|one or two|one by one|one at a time|one two three|dressed to the nines|the whole nine yards|two left feet|(?:makes|that's) two of us)\b/gi;
// Between a wrong number and the right one: "fifteen, no sorry, fifty".
// "It used to be 40, now it's 50" is no mistake: both are kept.
const TAKEN_BACK = /\b(?:sorry|i mean|i meant|make (?:that|it)|correction|scratch that|no wait|wait no|oh wait|actually|or rather)\b|^\W*(?:oh |or )?no\b(?!\s+(?:one|more|less|later))|\bno more like\b/i;
const MOVED = /\b(?:moved|moving|changed|changes|rescheduled|switched|pushed)\b/i;
// The same at the start of what is said next: "Oh, wait, wrong week. It's at 11:40."
const SAID_WRONG = /(?:^|[.!?]\s+)(?:(?:oh|ah|um|uh|hmm|er|well)[,.\s]+)*(?:hang on|hold on|no\b(?!\s+(?:one|more|less|later|problem))|sorry|wait|actually|correction|i mean|i meant|my mistake|scratch that|make that)|\b(?:wrong|misread|mistake|instead|that was|out of date|let's (?:say|make it)|would be better|^oh\b.*\blet's (?:leave|meet|go|start)\b|no, too \w+|^nearly\b|^oh\W+i (?:didn't|forgot)\b|(?:read|say|check|count|measure) (?:that|it) again|that's (?:a bit|a little|too) (?:long|short|much|many|early|late)|make it)\b/i;
const KEEP = 12;
const ROWS = 3;

/** Finds the numbers: [{ label, value, unit }], in the order of the text. */
function findNumbers(text) {
  const words = text.replace(/\u2019/g, "'").replace(/(\d)'s(?=\s+[a-z])/gi, '$1 is').replace(IDIOM, (idiom) => idiom.replace(/\S+/g, '~')).split(/\s+/).filter(Boolean)
    .map((w) => ({ word: w.replace(/^["'(]+|[.,!?;:"')]+$/g, '').replace(/[()]/g, ''), stop: /[.,!?;:]["')]*$/.test(w) && !/^[ap]\.m\.$/i.test(w) }));
  const at = (i) => words[i]?.word ?? '';
  const stop = (i) => !words[i] || words[i].stop;
  const isDigits = (i) => DIGITS.test(at(i));
  const isSpelled = (i) => SPELLED.test(at(i));
  const isOrdinal = (i) => ORDINAL.test(at(i));
  const digitsIn = (from, to) => words.slice(from, to + 1).map((w) => w.word).join('').replace(/\D/g, '');

  /** The last word of the plain number that starts here, or -1. */
  function numberEnd(start) {
    if (!isDigits(start) && !isSpelled(start)) {
      if (!NUMBER.test(at(start)) && !CODE.test(at(start))) return -1;
      return MIXED.test(at(start)) && (MIXED.test(at(start + 1)) || /^[A-Z]{3}$/.test(at(start + 1))) && !stop(start) ? start + 1 : start; // "NW1 6XE", "LK21 XYZ"
    }
    const belongs = isDigits(start) ? isDigits : isSpelled;
    const row = (from) => {
      let end = from;
      while (!stop(end) && (belongs(end + 1) || ZERO.test(at(end + 1)) || (ZERO.test(at(end)) && isDigits(end + 1)))) end += 1;
      return end;
    };
    let end = row(start);
    // A pause inside a phone number: "five five five, zero one nine nine", "077, 912, 456"
    for (;;) {
      if (!stop(end) || !belongs(end + 1)) break;
      const next = row(end + 1);
      const long = belongs === isDigits
        ? /^(?:0|\+)/.test(at(start)) && digitsIn(start, end).length >= 3 && digitsIn(end + 1, next).length >= 2
        : end - start >= 2 && next - end >= (ZERO.test(at(start)) ? 2 : 3);
      if (!long) break;
      end = next;
    }
    if (stop(end)) return end;
    // "two hundred and four", "two point five", "five and a half"
    if (/^(?:hundred|thousand)$/i.test(at(end)) && /^and$/i.test(at(end + 1)) && belongs(end + 2)) end = row(end + 2);
    if (/^point$/i.test(at(end + 1)) && belongs(end + 2)) end = row(end + 2);
    const half = words.slice(end + 1, end + 5).map((w) => w.word).join(' ').match(/^and (?:a (?:half|quarter)|three quarters)\b/i);
    return half ? end + half[0].split(' ').length : end;
  }

  /** The number that starts here with all that belongs to it: { to, unitAt, sure } or null. */
  function readNumber(i) {
    if (/^(?:noon|midday|midnight)$/i.test(at(i)) && LABEL.test(at(i - 1))) return { to: i, sure: true };
    // "an hour and a half", "three quarters of an hour"
    const ahead = words.slice(i, i + 5).map((w) => w.word).join(' ');
    const [amount, unit] = ahead.match(/^an? (\S+) and (?:a half|a quarter|three quarters)\b|^three quarters of an? (\S+)/i) ?? [];
    if (amount && UNIT.test(unit ?? at(i + 4))) return { to: i + amount.split(' ').length - 1, sure: true };
    // "half past seven", "quarter to nine", "half ten", "half an hour"
    if (/^(?:half|quarter)$/i.test(at(i)) && !stop(i)) {
      if (/^(?:past|to|after)$/i.test(at(i + 1)) && numberEnd(i + 2) >= 0) return { to: numberEnd(i + 2), sure: true };
      if (/^half$/i.test(at(i)) && LABEL.test(at(i - 1)) && (isSpelled(i + 1) || isDigits(i + 1))) return { to: i + 1, sure: true };
      const [part, whole] = ahead.match(/^\S+ (?:of )?an? (\S+)/) ?? [];
      return UNIT.test(whole) ? { to: i + part.split(' ').length - 1, sure: true } : null;
    }
    // "the twenty-first of May nineteen eighty-four"
    const ordinalEnd = isOrdinal(i) ? i : /^(?:twenty|thirty)$/i.test(at(i)) && isOrdinal(i + 1) ? i + 1 : -1;
    if (ordinalEnd >= 0) {
      let to = ordinalEnd;
      const month = /^of$/i.test(at(to + 1)) ? to + 2 : to + 1;
      if (!stop(to) && MONTH.test(at(month))) {
        const year = stop(month) ? -1 : numberEnd(month + 1);
        return { to: year >= 0 && !UNIT.test(at(year + 1)) ? year : month, sure: true };
      }
      if (!stop(to) && ORDINAL_AFTER.test(at(to + 1))) to += 1;
      return { to, sure: to > ordinalEnd || /\d|^(?:twenty|thirty)/i.test(at(i)) || MONTH.test(at(i - 1)) };
    }
    let to = numberEnd(i);
    if (to < 0) return null;
    // "four printers", but not "in two bags" or "the two brothers"
    const counted = !/^(?:one|oh|o|zero)$/i.test(at(i)) && !stop(to) && ((COUNTED.test(at(to + 1)) && !UNIT.test(at(to + 1))) || (!stop(to + 1) && MODIFIER.test(at(to + 1)) && COUNTED.test(at(to + 2)))) && !/^(?:in|the|these|those|my|his|her|our|your|their|or|about|other|last|first|next|us)$/i.test(at(i - 1));
    let sure = counted || !isSpelled(i) || to > i || LARGE_WORD.test(at(i)) || PLACE.test(at(i - 1)) || words.length === 1
      || (!/^(?:one|oh|o)$/i.test(at(i)) && stop(to) && found.length > 0 && !LOOSE_LABEL.test(at(i - 1)) && !/^the$/i.test(at(i - 1)))
      || (/^of$/i.test(at(to + 1)) && /^(?:the|our|my|your|these|those)$/i.test(at(to + 2)) && (/\d/.test(at(to + 3)) || isSpelled(to + 3)))
      || (!/^(?:one|oh|o)$/i.test(at(i)) && !/^the$/i.test(at(i - 1)) && ((stop(i - 1) && stop(to)) || (/^of$/i.test(at(to + 1)) && /^(?:us|you|them)$/i.test(at(to + 2))))); // "How many? Six?", "nine of us"
    // "25 to 30", "nine to five", "ten past six", "two or three"
    const second = !stop(to) && /^(?:to|till|until|through|or|past|and)$/i.test(at(to + 1)) ? numberEnd(to + 2) : -1;
    if (second >= 0 && (!/^(?:and|or)$/i.test(at(to + 1)) || (/^and$/i.test(at(to + 1)) ? /^between$/i.test(at(i - 1)) : UNIT.test(at(second + 1))))) {
      to = second;
      sure = true;
    }
    if (!stop(to) && /^out$/i.test(at(to + 1)) && /^of$/i.test(at(to + 2)) && numberEnd(to + 3) >= 0) to = numberEnd(to + 3); // "7 out of 10"
    // "two for £7"
    const price = i === to && !stop(to) && /^for$/i.test(at(to + 1)) && /^(?:\d|[a-z]+)$/i.test(at(i)) ? numberEnd(to + 2) : -1;
    if (price >= 0 && !(UNIT.test(at(price + 1)) || /^(?:to|or|and)$/i.test(at(price + 1)))) {
      to = price;
      sure = true;
    }
    let unitAt = -1;
    // "He's six, and his sister's four", "the kids are three, five and eleven"
    if (/^for$/i.test(at(to + 1)) && /^and$/i.test(at(i - 1)) && found.length && words.slice(last + 1, i).some((w) => /^for$/i.test(w.word))) sure = true; // "two for the pool and three for the spa"
    if (/^for$/i.test(at(i - 1)) && /^(?:table|room|booking|reservation|tent)$/i.test(at(i - 2))) sure = true;
    if (/^(?:under|over)$/i.test(at(i - 1)) && /^(?:kids|children|anyone|everyone|people|those|adults)$/i.test(at(i - 2))) sure = true;
    if (/^an?$/i.test(at(i - 1)) && !/^one$/i.test(at(i)) && (/^(?:rolled?|threw|throw)$/i.test(at(i - 2)) || (/^and$/i.test(at(i - 2)) && dice === i - 3))) { sure = true; dice = to; } // "a six and a four"
    if (!/^one$/i.test(at(i)) && /^of$/i.test(at(to + 1)) && /^(?:my|our|your|his|her|their|the)$/i.test(at(to + 2)) && COUNTED.test(at(to + 3))) sure = true; // "four of my cousins"
    // "750 residents and one shop"
    if (/^one$/i.test(at(i)) && /^and$/i.test(at(i - 1)) && found.at(-1)?.unit && last === i - 2 && !stop(to) && stop(to + 1) && MODIFIER.test(at(to + 1)) && !VAGUE.test(at(to + 1))) return { to: to + 1, unitAt: to + 1, sure: true };
    const nearly = /^(?:nearly|almost|only|just|already|turning|now)$/i.test(at(i - 1)) ? 1 : 0;
    const who = /^(?:is|are|was|were|turned)$/i.test(at(i - 1 - nearly)) ? at(i - 2 - nearly) : at(i - 1 - nearly).match(/^(.+)'(?:s|re)$/)?.[1];
    if (!/^one$/i.test(at(i)) && (stop(to) || /^(?:and|now|already)$/i.test(at(to + 1))) && (PERSON.test(who ?? '') || /^(?:beats|pages|rooms|floors|rows|lanes|gates|platforms|tracks|chapters|questions|seats|numbers|exits|bays|tables|holes)$/i.test(at(i - 1)) || (i > 0 && ages === i - 1))) {
      sure = true;
      ages = !stop(to) && /^and$/i.test(at(to + 1)) ? to + 1 : to;
    }
    if (/^(?:be|turn|turns|turning)$/i.test(at(i - 1)) && /^(?:in|on|next|tomorrow|this|soon)$/i.test(at(to + 1))) sure = true; // "he'll be nine in March"
    if (/^and$/i.test(at(i - 1)) && /^(?:are|were)$/i.test(at(to + 1)) && found.length) sure = true; // "and four are missing"
    if (!stop(to) && /^more$/i.test(at(to + 1)) && !stop(to + 1) && UNIT.test(at(to + 2)) && !/^one$/i.test(at(i))) return { to: to + 2, unitAt: to + 2, sure: true }; // "two more weeks"
    if (!stop(to) && MONTH.test(at(to + 1)) && !/^(?:may|march)$/.test(at(to + 1))) {
      to += 1;
      sure = true;
    } else if (!stop(to) && sure && !stop(to + 1) && !PLACE.test(at(i - 1)) && (!UNIT.test(at(to + 1)) || (/^star$/i.test(at(to + 1)) && COUNTED.test(at(to + 2)))) && !COUNTED.test(at(to + 1)) && MODIFIER.test(at(to + 1)) && (COUNTED.test(at(to + 2)) || (/^(?:square|cubic|heaped|level)$/i.test(at(to + 1)) && UNIT.test(at(to + 2))))) {
      to += 2; // "22 party hats", "12 square metres"
      unitAt = to - 1;
    } else if (!stop(to) && (UNIT.test(at(to + 1)) || (sure && (!PLACE.test(at(i - 1)) || /^(?:order|press|mark|dial)$/i.test(at(i - 1))) && COUNTED.test(at(to + 1))))) {
      to += 1;
      unitAt = to;
      sure ||= !/^one$/i.test(at(i)) || !VAGUE.test(at(to)) || (/^for$/i.test(at(i - 1)) && stop(to) && !/^second$/i.test(at(to)));
      const unit = at(to);
      const joined = /^(?:and|of)$/i.test(at(to + 1)) ? to + 2 : to + 1;
      const rest = stop(to) ? -1 : numberEnd(joined);
      const pair = PAIRS.find(([big, small]) => big.test(unit) && (small.test(at(rest + 1)) || (joined === to + 1 && !UNIT.test(at(rest + 1)))));
      if (rest >= 0 && !stop(rest) && pair?.[1].test(at(rest + 1))) to = rest + 1;
      else if (rest >= 0 && (pair || (SETS.test(unit) && /^of$/i.test(at(to + 1))))) to = !stop(rest) && COUNTED.test(at(rest + 1)) ? rest + 1 : rest;
    } else if (PLACE.test(at(i - 1)) && !stop(to) && /^[A-Z]$/.test(at(to + 1)) && at(to + 1) !== 'I') to += 1; // "Room 12 B"
    if (!/^one$/i.test(at(i)) && LABEL.test(at(i - 1)) && (stop(to) || !words[to + 1] || !LOOSE_LABEL.test(at(i - 1)))) sure = true;
    return { to, unitAt, sure };
  }

  /** The words before a number that say what it is: "platform", "code", "at". */
  function labelOf(i) {
    if (!i || stop(i - 1)) return { label: '', from: i };
    let from = i;
    while (from > 0 && !stop(from - 1) && /^[A-Z]{1,3}$/.test(at(from - 1)) && !/^(?:I|OK)$/.test(at(from - 1))) from -= 1; // "Gate B 14"
    const letters = words.slice(from, i).map((w) => w.word);
    let near = from - 1;
    if (letters.length === 0 || PLACE.test(at(near))) {
      // "the code for the door is 4711"
      for (let k = near; k >= 0 && k > near - 5 && !stop(k); k -= 1) {
        if (PLACE.test(at(k)) && (k === near || /^is$/i.test(at(near)))) return { label: [at(k), ...letters].join(' '), from: k };
        if (/\d/.test(at(k))) break;
      }
      if (near >= 0 && !stop(near) && !NO_MEANING.test(at(near)) && at(near) !== '~') return { label: [at(near), ...letters].join(' '), from: near };
    }
    return { label: letters.join(' '), from };
  }

  const found = [];
  let dice = -1;
  const wrong = []; // numbers that were taken back
  let ages = -1; // where the last age ended
  let last = -1; // the last word of the number before
  for (let i = 0; i < words.length; i += 1) {
    const between = words.slice(last + 1, i).map((w) => w.word).join(' ');
    const better = found.length > 0 && i - last <= 14
      && (TAKEN_BACK.test(between) || /\b(?:hang on|hold on|wrong|misread|my mistake|let me (?:look|check|see)|changed it)\b/i.test(between) || words.slice(last + 1, i).some((w, k) => /^no$/i.test(w.word) && stop(last + k) && !/^(?:one|more|less|problem)$/i.test(at(last + k + 2))));
    let number = readNumber(i);
    if (!number || !(number.sure || (better && isSpelled(i)))) continue;
    // "Did I say 18? I meant 15 metres.", "number 66, sorry, 68, 66 was the neighbours"
    const plain = words.slice(i, (number.unitAt > 0 ? number.unitAt : number.to + 1)).map((w) => w.word).join(' ').toLowerCase();
    if (/\bdid i say(?: \w+)?$/i.test(words.slice(0, i).map((w) => w.word).join(' ')) || (wrong.includes(plain) && /^(?:is|was)$/i.test(at(number.to + 1)))) {
      last = number.to;
      i = number.to;
      continue;
    }
    // "It's B12 now, not B9", "not five but six". "Eight minutes, not ten" may be worth reading.
    const refused = /\b(?:not|instead of|rather than)(?: (?:at|on|in|the|for|platform|gate|room|number))*(?: \w+)?$/i.test(PLACE.test(at(i - 1)) || !/\w/.test(between) ? between : between.replace(/(\bnot|\binstead of|\brather than) (?!at|on|in|the|for)\w+$/i, '$1 - -'));
    const notLabel = found.length && new RegExp(`^(?:but )?not (?:\\w+ )?${found.at(-1).label.replace(/\W/g, '.') || '-'}$`, 'i').test(between); // "bell 13, not bell 30"
    // "27 dollars instead of 35 dollars": the old price is worth knowing
    const oldPrice = /\binstead of$/i.test(between) && /^(?:euros?|dollars?|pounds?|cents|pence|quid)$/i.test(at(number.unitAt));
    if (!oldPrice && (refused || notLabel) && ((notLabel) || (/^(?:it's|that's|they're|he's|she's|we're|i'm|but)$/i.test(at(number.to + 1)) && words.slice(number.to + 2).some((w) => /\d/.test(w.word) || SPELLED.test(w.word))) || (found.length && (!found.at(-1).unit || (number.unitAt >= 0 && at(number.unitAt).toLowerCase() === found.at(-1).unit.toLowerCase()) || /\b(?:now|changed|moved)\b/i.test(text))) || /^but$/i.test(at(number.to + 1)))) {
      if (found.at(-1)?.value.toLowerCase() === words.slice(i, number.to + 1).map((w) => w.word).join(' ').toLowerCase()) found.pop(); // "eighteen, no, not eighteen"
      last = number.to;
      i = number.to;
      continue;
    }
    let start = i;
    let moved = false;
    // "moved from 2:30 to 4:15": only the new one counts. "Gone up from 3.20 to 3.60": both do.
    const to = words.slice(i, number.to + 1).findIndex((w) => /^to$/i.test(w.word));
    const earlier = words.slice(Math.max(0, i - 6), i).map((w) => w.word).join(' ');
    if (to > 0 && /^from$/i.test(at(i - 1)) && MOVED.test(earlier)) {
      start = i + to + 1;
      number = { ...readNumber(start), sure: true };
      moved = true;
    } else if (to > 0 && /^from$/i.test(at(i - 1)) && /\b(?:up|down|increased|dropped|cut|raised|went|gone|risen|rose|fell|fallen|grown|grew|jumped)\b/i.test(earlier)) {
      number = { to: i + to - 1, sure: true };
    }
    const { unitAt = -1 } = number;
    const hasUnit = unitAt >= 0;
    const item = {
      label: moved ? '' : labelOf(i).label,
      value: words.slice(start, (hasUnit ? unitAt : number.to + 1)).map((w) => w.word).join(' ').replace(/ more$/i, ''),
      unit: hasUnit ? words.slice(unitAt, number.to + 1).map((w) => w.word).join(' ') : '',
    };
    // "Bus 32. No, bus 32 goes to the zoo. It's bus 35.": the same kind of number again, after a "no"
    const same = found.findIndex((f) => f.label && item.label && f.label.toLowerCase() === item.label.toLowerCase() && (isPlace(f) || /^(?:say|bus|tram|train|line|counter|till|desk|lane|table|locker|gate|seat|row|track|bay|court|pitch|hole)$/i.test(f.label)) && f.value !== item.value
      && words.slice(f.at, i).some((w) => /^(?:no|oh|sorry|wait|actually)$/i.test(w.word)));
    if (same >= 0) found.splice(same, 1);
    item.at = i;
    item.partOfDay = /^(?:in the (?:morning|afternoon|evening)|at night|tonight)\b/i.test([1, 2, 3].map((k) => at(number.to + k)).join(' '));
    item.denied = [at(i - 1), at(i - 2), at(i - 3)].some((w) => /n't$|^not$/i.test(w)); // "we don't have eighteen tables, we have twenty"
    const old = found.at(-1);
    if (same < 0 && old && (better || (old.denied && !item.denied && i - last <= 8)) && sameKind(old, item)) {
      found.pop();
      wrong.push(old.value.toLowerCase());
      if (old.value === item.value && /^(?:is|has|was)$/i.test(at(number.to + 1))) item.denied = true; // "no, the 8:20 is a Sunday train"
      if (old.value === item.value) item.at = old.at; // "counter 8, no, counter 8 has just closed"
      if (!isPlace(item)) item.label = old.label;
      item.unit ||= old.unit;
    }
    if (!found.some((f) => sameNumber(f, item))) found.push(item);
    last = number.to;
    i = number.to;
  }
  return found;
}

const isPlace = ({ label }) => PLACE.test(label.split(' ')[0]);
const isTime = ({ label, value, unit }) => /^(?:[ap]\.?m|o'?clock)/i.test(unit)
  || (!unit && (/^\d{1,2}:\d\d$|\b(?:past|half|quarter)\b/i.test(value) || /^(?:at|until|till|by|before|after)$/i.test(label)));
/** Can the second be a correction of the first? "Room 12, sorry, at 3:30" is not. */
function sameKind(a, b) {
  const same = (x, y) => x.toLowerCase().replace(/s$/, '') === y.toLowerCase().replace(/s$/, '');
  if (isPlace(b)) return same(a.label.split(' ')[0], b.label.split(' ')[0]) || !(isPlace(a) || isTime(a) || a.unit);
  if (isTime(b)) return isTime(a) || !(isPlace(a) || a.unit);
  if (b.unit) return a.unit ? same(a.unit, b.unit) || same(a.value, b.value) : !isPlace(a) && !isTime(a);
  return true;
}
/** The same number said again, perhaps with less around it. */
function sameNumber(a, b) {
  const same = (x, y) => x.toLowerCase() === y.toLowerCase();
  return same(a.value, b.value) && same(a.unit, b.unit) && (same(a.label, b.label) || !isPlace(a) || !isPlace(b));
}

// "at ten thirty-five" is quicker to read as "at 10:35". Without "at" it could be a price.
const HOURS = 'one two three four five six seven eight nine ten eleven twelve'.split(' ');
const TEENS = 'ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ['twenty', 'thirty', 'forty', 'fifty'];
const CLOCK = new RegExp(`^(${HOURS.join('|')}) (?:(${TEENS.join('|')})|(${TENS.join('|')})(?:[- ](${HOURS.slice(0, 9).join('|')}))?|(?:o|oh) (${HOURS.slice(0, 9).join('|')}))$`, 'i');

function inDigits({ label, value, unit, partOfDay }) {
  const text = value.toLowerCase();
  if (!/^(?:at|until|till|by|before|after)$/i.test(label) || (unit && !/^(?:[ap]\.?m|o'?clock)/i.test(unit))) return value;
  const time = text.match(CLOCK);
  if (!time) return partOfDay && HOURS.includes(text) ? `${HOURS.indexOf(text) + 1}:00` : value;
  const [, hour, teen, ten, one, small] = time;
  const minutes = teen ? 10 + TEENS.indexOf(teen) : ten ? 20 + 10 * TENS.indexOf(ten) + (one ? HOURS.indexOf(one) + 1 : 0) : HOURS.indexOf(small) + 1;
  return `${HOURS.indexOf(hour) + 1}:${String(minutes).padStart(2, '0')}`;
}

const show = (item) => [item.label, inDigits(item), item.unit].filter(Boolean).join(' ')
  // "K L 5 2 8" = "KL 528"
  .replace(/\b((?:[A-Z] ){2,})(\d(?: \d)+)\b/g, (code, letters, digits) => `${letters.replace(/ /g, '')} ${digits.replace(/ /g, '')}`);

/** A long number needs more than one row to stay readable. */
const rowsOf = (item, isLarge) => (show(item).length > 48 ? 3 : show(item).length > (isLarge ? 16 : 18) ? 2 : 1);

/** The last words of a line, as many as fit. */
function ending(text, most = 19) {
  const words = text.trim().split(/\s+/);
  let from = words.length - 1;
  while (from > 0 && words.slice(from - 1).join(' ').length <= most) from -= 1;
  return words.slice(from).join(' ');
}

export default function (glasses) {
  const { display, button, speech } = glasses;
  let items = []; // newest first
  let chosen = 0;
  let latest = '';

  /** The chosen number, and as many of its neighbours as there is room for. */
  function inView() {
    const view = [chosen];
    let free = ROWS - rowsOf(items[chosen], true);
    for (const i of [chosen - 1, chosen + 1, chosen + 2, chosen - 2]) {
      const isNext = view.includes(i - 1) || view.includes(i + 1);
      if (!items[i] || !isNext || rowsOf(items[i]) > free) continue;
      view.push(i);
      free -= rowsOf(items[i]);
    }
    return view.sort((a, b) => a - b);
  }

  function draw() {
    display.clear();
    if (!items.length) {
      display.textBox('Numbers will stay here', 40, 78, 176, 92, { size: 28, color: '#a0a0a0' });
    } else {
      let y = 48;
      for (const i of inView()) {
        const height = rowsOf(items[i], i === chosen) * 39;
        display.textBox(show(items[i]), 36, y, 184, height, { size: i === chosen ? 32 : 24, color: i === chosen ? '#ffd400' : '#ffffff' });
        y += height;
      }
      if (items.length > inView().length) display.textBox(`${chosen + 1} of ${items.length}`, 78, 163, 100, 24, { size: 20, color: '#a0a0a0' });
    }
    if (latest) display.textBox(latest, 36, 184, 184, 24, { size: 20, color: '#a0a0a0' });
    display.show();
  }

  speech.onText((text) => {
    latest = ending(text);
    const found = findNumbers(text);
    if (found.length) {
      // The first number of a correction takes the place of the newest one like it.
      const before = text.slice(0, Math.max(0, text.toLowerCase().indexOf(found[0].value.toLowerCase())));
      const wrong = SAID_WRONG.test(before) || /^\W*\S+(?: \S+){0,2} (?:would be|is|works) better\b/i.test(text.slice(before.length)) ? items.slice(0, 4).find((item) => sameKind(item, found[0]) && !sameNumber(item, found[0])) : null;
      const old = items.filter((item) => item !== wrong && !found.some((f) => sameNumber(f, item)));
      items = [...found, ...old].slice(0, KEEP);
      chosen = 0;
    }
    draw();
  });
  button.onSingle(() => { if (items.length) chosen = (chosen + 1) % items.length; draw(); });
  button.onDouble(() => {
    items.splice(chosen, 1);
    chosen = Math.max(0, Math.min(chosen, items.length - 1));
    draw();
  });
  button.onLong(() => { items = []; chosen = 0; latest = ''; draw(); });
  draw();
}
