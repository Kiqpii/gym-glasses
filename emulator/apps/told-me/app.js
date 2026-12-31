// "First do this, then that, and finally ..." becomes a list of single steps.
// Small talk around the instructions is left out, and "no sorry, the second
// left" changes the step before it.
const any = (list) => `(?:${list.trim().replace(/ /g, '|')})`;

// Words that start an instruction wherever they stand after a comma. The long tail of SURE and MAYBE
// comes from WordNet 3.0 (Princeton University) and word counts in the Brown Corpus.
const SURE = any("attach detach connect disconnect insert spray hop pedal go take turn walk run knock ring open close shut press push pull hold put add stir mix whisk pour cut chop peel boil bake heat preheat simmer serve sprinkle spread flip drain uncover wait call ask tell bring get grab pick give leave make check look find follow cross pass keep stop start switch set fill empty write read count let let's remove unscrew wash rinse wipe plug unplug click tap enter exit select choose drop lock unlock lift lower send buy pay ride don't do stay continue head throw try repeat use move slide tighten loosen climb sit stand say see meet come be remember print save swallow breathe stretch twist hang shake rub scrub sweep unload align draw swipe dial unwrap melt grate mash blend marinate garnish rotate reach lean kneel jump swim hurry avoid ignore return speak listen apply install restart reset never always collect download upload replace drink eat sand polish paint drill hammer unpack pack water trim dust iron unfold twirl refill top tidy wear hide warn wake book finish crack soak cancel confirm mind crush log zoom nip beat thaw reheat lay arrange deliver reply inhale exhale squat scroll dissolve submit register explain scrape describe discuss invite introduce remind prepare organise organize decide compare correct translate forgive promise apologise apologize concentrate relax tuck toss drizzle dunk stab unzip fasten undo assemble dismantle uninstall reboot highlight underline delete rename archive bookmark mute unmute dim borrow lend fetch carry remain sleep crouch descend approach veer overtake indent recycle compost disinfect defrost grease knead separate combine shave plait groom sew knit unblock bleed prune sow mow bury harvest revise practise memorise memorize recite pronounce solve calculate divide multiply subtract attend join subscribe renew postpone reschedule notify inform thank greet reduce flatten chuck shove jot scribble laminate photocopy assign delegate verify inspect examine abolish absorb abstain accelerate accentuate accept accommodate accompany accomplish accumulate accuse accustom achieve acknowledge acquaint acquire activate adapt adhere adjourn adjust administer admire admit adopt adore advertise advise affect affirm affix afford agitate allocate allot allow alter amass amble amend amuse analyse analyze announce anticipate appease applaud appoint apportion appraise appreciate apprehend approve arbitrate argue arouse arrive ascend ascertain assert assess assimilate assume assure attain attract augment authenticate authorize automate avert await awaken babble badger baffle balk balkanize banish baptize bask baste bathe bawl beautify beckon beg begin bevel bewail beware blacken bless blink blush boo bother brandish broaden budge build cackle calibrate capitalize captivate carve cascade catapult catechize categorize cater cease celebrate centralize certify chafe characterize cherish chew chide choke choreograph chortle circulate circumscribe cite clamber clamp clarify clasp classify clench clobber clog clothe coalesce coax coddle coerce collaborate commemorate commence commend commiserate commit communicate commute compel compensate compete compile complain complicate comply compose comprehend compute conceal conceive conciliate conclude concur condense confer confess confide confine confiscate conform confound confront confuse congeal congratulate congregate conquer conserve consider consign consolidate construct construe consult consume contaminate contemplate contradict contribute contrive convene converge convey convince convulse cooperate cope correlate correspond corroborate corrode cosponsor counteract crave crawl create cremate cringe criticise criticize crochet croon crumble crystallize cuddle cultivate curl curtail dampen dangle darken dart daunt dazzle deceive decelerate decertify declaim declare decompose decorate decry dedicate deduce deduct deem deepen defend defer define defraud defray defy degrade delimit delude demolish demonstrate denote denounce deny depart depict deplore deploy depose depress deprive despatch despise destine destroy detain detect deter deteriorate determine detest detonate detract devastate develop deviate devise devote devour diagnose differentiate dignify digress dilate diminish dine disable disabuse disappear disapprove disarm disassemble disband disbelieve discard discern disclose discontinue discourage discover discriminate disengage disentangle dishearten disintegrate dislodge dismiss dismount disobey disown dispel dispense disperse displace dispose disprove disqualify disrobe disrupt dissect disseminate dissipate dissuade distill distinguish distort distract distribute disturb divert divest dominate donate dovetail downgrade doze dramatize dribble droop drown dub dump dwell earn economize edit educate efface eject elect elevate elicit eliminate elude emancipate embark embody embroider emerge emigrate emit emphasize employ empower emulate enable enact encamp enchant enclose encompass encourage encroach endanger endear endorse endow endure enforce engage enhance enjoin enjoy enlarge enlist enliven enmesh enrich enrol enroll ensure entertain entitle entrust enunciate envelop envisage envision equate equilibrate equip eradicate erase erode err erupt espouse establish evacuate evade evaluate evaporate evoke evolve exacerbate exaggerate exalt exasperate excel except excite exclaim exclude execute exemplify exert exonerate exorcise expand expedite expel expire explode explore expose expound extend extenuate exterminate extinguish extrapolate extricate facilitate fade fail falsify falter fascinate fathom fatten faze fidget fix flake flatter flaunt flee flinch flirt float flog flout forbid foreclose forego foresee forestall forget forgo formalize formulate forsake fortify fraternize fret frighten frown frustrate fulfil fulfill fume furnish garner generalize generate germinate gesticulate gild gird glean glide glorify glower gnaw gobble gouge govern grapple gratify graze grind grok grope grovel grow guzzle harden hark harry hasten heal heave heighten hesitate hibernate hijack hinder hobble hoist homogenize hover humanize humiliate hurl hurtle hustle identify idolize ignite illuminate illustrate imbibe imitate immerse impair impale impart impede imperil impersonate implore imply impose impress imprison improve improvise impute inactivate inaugurate incise incite include incorporate incubate indicate induce indulge infect infer infest infiltrate inflame inflate inflict infuriate ingest inhabit inherit inhibit initiate inject injure innovate inquire inscribe insist inspire instal instigate instruct insulate insure integrate intend intensify interact intercede interfere interject interlace internalize interpenetrate interpose interpret interrupt intersect intertwine intervene interweave intimidate intone intrude invade invalidate invent invert invest investigate invoke irrigate irritate isolate itemize jabber jeer jeopardize jilt jostle justify lacerate lampoon laze learn leer legislate lengthen lessen liberate lick linger lionize liquidate locate lose lurk magnetize magnify maintain maltreat manage manipulate marry materialize matriculate maximize meddle meditate mend mew migrate mince mingle minimize misconstrue misinterpret misjudge mislead misplace misrepresent misunderstand miter mitigate mobilize modernize modify moisten mollify monopolize motivate mottle mould mourn muffle mutter nab nag nationalize navigate negate negotiate nestle neutralize nominate nourish obey oblige obliterate observe obstruct obtain occupy offend offer officiate offset ogle omit operate oppose ordain oust outdistance outdo outface outgrow outlive outnumber outrun outsmart outweigh overburden overcome overeat overemphasize overexpose overfill overhear overheat overlap overlook overpower overreach override overshoot overturn overwhelm pacify paddle pamper pant paralyze pare partake participate patronize pave peddle pelt penalize penetrate perceive perform permeate perpetuate persecute persevere persist personify persuade pervade pester pilfer plead plod plunk poach polarize ponder populate portray pounce prance pray preach precede preclude predict prescribe preserve preside presume presuppose pretend prevail prevent probe proclaim procrastinate procure produce profess proffer prohibit prolong promote promulgate propel propose proscribe prosecute protect protrude prove provide provoke pry publicize publish puff punish purify purl pursue quadruple qualify quell quench quicken quit quote radiate raise ramble ransack ratify rationalize react reactivate readjust reaffirm realize reap reappear rearrange reassemble reassert reassign reassure reawaken rebuild rebuke rebut recall recapitulate recapture recede receive reckon reclaim reclassify recollect recommend reconcile reconsider reconstruct reconvene recount recover recreate recur rededicate redeem redirect rediscover redistribute redouble reelect reenact reestablish reexamine refashion refer refinance refine reflect refuel refuse refute regain regulate rehearse reimburse reinforce reinstall reinterpret reiterate reject rejoice rejoin relate relegate relent relieve relinquish relive reload rely remake remand remarry reminisce remodel remonstrate rend render reopen reorder reorganize repay repel replenish represent repress reprimand reproduce repudiate repulse require reread rescind reside resign resist respond restate restock restore restrain restrict resuspend retain retaliate retard retch rethink retire retrace retract retrieve reunite revamp reveal revert revitalize revive revolve rid riffle rip ripen rivet roam rob rouse rove ruffle rummage sag salivate satiate satisfy saute savvy scarify scoff scold scoot scour scrutinize scuff scurry scuttle sear seclude seek seep segregate seize sell sensitize settle sever shamble sharpen shatter shimmy shirk shoot shorten shrink shudder shun shuttle sicken sidestep sidle sift signify simplify simulate situate sizzle skim slacken slap slash slink smack smolder smother smuggle snag snap snatch snicker sniff snoop snore snub snuggle soar sob socialize soften solicit soothe spearhead specialize specify speculate spend spill spoil sprout spurn sputter squawk squirm stabilize stagger stalk stammer startle stave steal sterilize stiffen stifle stimulate stipulate stomp straddle straggle straighten stratify strengthen strew strive strop strum stumble stun stutter subdue subjugate submerge subside subsidize substantiate subtend succumb suffocate suffuse suggest summarize summate summon sunder superimpose superintend supersede supervise supplant suppress surmount surpass surround survive suspend sustain swagger swear swindle symbolize sympathize synchronize synthesize systematize tabulate tamper tarry tat teach televise tempt terminate testify theorize thicken thrash threaten throb tolerate topple totter trample transact transcend transcribe transform transmit transmute transplant transpose traverse treat tremble trespass trudge twine underestimate undergo undermine underrate underscore understand understate undertake underwrite undress unearth unhitch unify unite universalize unleash unravel unscramble unsolder unteach unthaw untie unwire update upgrade uphold utilize vacate validate vary vibrate victimize vie vindicate violate visualize vocalize wade waive wallow wander wane weaken wend whimper widen wield win wince withdraw wither withhold withstand wobble woo wrench wrestle wriggle sing fling cling wring sling shred embed slather rewind unroll unclog refold camp sprint curtsey plump restring graft unsubscribe hem mulch puree sweeten squirt swirl compact reconnect unlace lace defog declutter resend retype recharge refasten rethread reseal realign unpin crimp braid caulk whittle blanch sieve zest skewer truss julienne sterilise sanitise sanitize vacuum squeegee hydrate stow moor tether belay swap babysit spin honk shield wedge");
// These are also names of things ("bread, tape and an iron"), or describe them:
// they need an object behind them.
const MAYBE = any("brush hand stick cook slice dice roast fry cool fold roll season cover sign clean dry type place show drive change test catch tie squeeze load charge measure mark scan sort stack wrap warm taste report watch bend step feed share point pop rest strain work play pause lie shop have squash tip poke strap clip zip paste swap exchange rent hire haul drag tow nudge aim rise bear merge reverse hoover chill freeze whip pet stitch nail tile plaster weed plant dig study practice spell reserve welcome hug steam coat dip bin sketch trace colour color label tag number staple fax gather forward abandon abstract abuse acclaim accord act address advance advocate aid alarm alert alight alternate ambush anchor answer appeal approximate arch arrest articulate assault assent assist associate attack attempt attribute audition avail awake award backstitch balance ban bang bankrupt bar barbecue barge barricade base bat batter beam belch bellow benefit bid bind bite blame blast blaze bleat blister block bloom blossom blow blunt blur bluster boast bob bog bolster bomb boom boost border bore bounce bow boycott brace brag breach break bribe bristle broadcast broil brood bruise bubble buck buckle bud buffer buffet bulge bump burn burrow burst bust bustle butt buzz bypass cable calm camouflage campaign canvass cap capture care caress caricature cart cast catalogue caution cement centrifuge challenge chant chart chase chat chatter cheat cheer chuckle cipher claim clamor clang clap clatter claw climax clinch cluck cluster clutch cock coil coin collapse collar combat command comment commune compliment compound compress compromise conduct consent consort consummate contact contest contract contrast control converse convert convict coordinate corral corrupt cough counsel counterattack counterbalance crackle cradle crane crash creak credit creep cripple crow crowd crown cruise cry curb cure curse cushion dab damage dance dare darn dash deal debut decay decree defeat delay demand dent deposit design designate dictate diffuse digest dilute direct discharge discipline discount disdain disgrace disguise dishonor dispatch display dispute disregard dissent distrust dive divorce dock document dodge doom dot double draft drape dread dress drift drip duck duplicate dwarf ease echo eclipse elaborate embrace encounter end endeavor erect escape escort estimate excuse exempt exercise exhaust exhibit experiment exploit export express extract fancy favor feather feint fete fight file filter finance fire flame flank flap flare flash flex flick flicker flock flood flop flourish flow flurry flush flutter fly focus foil fool force forecast forfeit forge form foster foul frame fumble fuse fuss gallop gamble gasp gauge gaze giggle glance glare glaze gleam glimpse glint glisten glitter glow goad graduate grant grasp grill grimace grin grip groan growl grumble grunt guarantee guard guide gull gulp gush haggle hail halt hamper handle harangue harbor harness harrow hatch haunt help herald herd hike hint hit hitch holler honeymoon honor hook hoot howl huckster huddle humble hunch hunt hush idle implement import imprint incarnate incline institute insult intercept interview itch jab jam jerk joke jolt judge keynote kick kiss knot lag lap lapse lash latch laugh launch lavish layer leap lease lecture levy limit limp link list litter lodge loom lounge lug lull lump lunge lurch lure maneuver manifest manufacture map mar march marshal marvel mask masquerade massage master match mate mention merit mesh mirror mistake mistrust misuse moan mock mold monitor mortar mount mumble murmur muse muster neglect nest nickname nod notch note notice nurse nurture obscure orient outlaw outline outrage overflow overhaul overload overrun overthrow pace pad pall pan panic parade parallel pardon pat patrol paw peck peer pen pepper perch permit petition photograph picket pierce pile pillage pin pinch pinpoint pioneer pitch plague plan plank please pledge plot plow pluck plunder plunge poise poison pose postulate pound praise precipitate precondition prejudice prick prod project prompt prop prostrate protest prowl pucker pulse pump punch purchase purge putt puzzle quake quarrel query question quickstep quiver race rack rage raid rally ram range rap rattle rear rebel rebound rebuff recess recoil record recruit redress reek reel refrain rehash reign relay release relish remark remedy repair repeal reproach repute request requisition rescue resolve resort respect resume retort retreat revel revere reverence review reward rewrite rhyme riddle ridicule rig ripple risk roar romp rot ruin rule rumble rush rust rustle sacrifice safeguard sail salute salvage sanction savor scamper scare scatter schedule score scorn scout scowl scramble scratch screech screen scribe seal search seat secure shape shed shepherd shield shift shine shiver shout shower shriek shrug shuffle shy sigh signal silhouette sink sip skid skip skirt slam slant slate slaughter slip slit slop slug sluice slumber slump smash smile smirk smoke smooth snarl sneak sneer snort sock solace solder sour spade span spare spark sparkle spear speed spice spin spiral spit splash splinter split sponge sponsor spot spout sprawl spur spy squall squeak squeal squint stain stake stamp stampede stare steer stem stoop store strand stray streak stream stride strike strip stroke struggle strut stud stuff stunt subordinate substitute suck sue supplement supply support surge surmise surrender survey suspect swamp swarm sway sweat swell swerve swivel swoop tack tackle tailor talk tally tame taper taunt tear tease telephone telescope thread thrill throng throttle thrust thud thump thwart tick tilt tinkle tire toast toil touch trade trail tramp transfer transport trap travel tread trigger triple trot trumpet trundle tug tumble tune tunnel twitch upset urge usher utter veil vent venture vest veto visit volunteer vote vow wag wager wail wallop warp warrant waste wave waver wax weave weld whack wheel wheeze whine whinny whirl whisper whistle whiz whoop wiggle wilt wind wink witness wonder worry worship wrangle wreck wrinkle yank yawn yell yelp yield regret swing string spring");
// These even need "the" or "it": "salt and oil on the way" is a list.
const THING = any("tape glue bolt screw mop iron book order post mail email water top line button salt butter oil comb train park phone text rake copy position initial prime thin chalk");
const NUMBER = any('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred half');
const THE = `(?:${any("today's tomorrow's tonight's the a an your my his her their our it them this that these those some any all both each every everything me him us")})\\b`;
const OBJECT = `(?:${THE}|${any("to at for on in into out off up down over under with until till left right back past around through straight here there again well gently slowly by from ask when if early late first home outside inside upstairs downstairs uphill downhill light alongside every")}|${NUMBER}|\\d+)\\b`;
const VERB = `(?:${SURE}\\b(?!['-]|\\s+(?:is|are|was)\\b)|${MAYBE}\\s+${OBJECT}|${THING}\\s+${THE}|park\\s+(?:next|outside|behind|near|opposite)\\b|mop\\s+up\\b|(?:hit|press)\\s+(?:enter|send|save|reply|record|play|start|stop|delete|escape|return|pause)\\b|key\\s+in\\b|spoon\\s+(?:in|on|over)\\b|slow\\s+down\\b|(?:jack\\s+up|(?:step|brush|back|move)\\s+(?:away|back|aside|off)|hold\\s+on\\s+to|(?:feel|look|search|reach|listen)\\s+for)\\b|clear\\s+(?:up|out|away|off)\\b|thin\\s+out\\b|fork\\s+(?:left|right)\\b|row\\s+(?:faster|slower|harder|across|towards|back)\\b|rock\\s+(?:from|back|gently)\\b|round\\s+(?:up|down)\\b|cycle\\s+(?:to|along|over|past|through|across|back|home|down|up|around|round)\\b|saw\\s+(?:along|through|off)\\b|saw\\s+(?:the|it|them|this|that)\\b(?: \\w+){0,3}? in (?:half|two)\\b|screw\\s+(?:in|on)\\b|${THING}\\s+(?:up|down|off|out)\\s+${THE}|(?:let|leave) (?:him|her|them|it)\\b)`;
const POLITE = `(?:(?:can|could|would|will) you(?: (?:possibly|maybe|perhaps|kindly|quickly|please|just))?|why don't you|you could|(?:it would|it'd) be (?:great|good|nice|lovely|better|best) if you(?: could)?|(?:i'd|i would) (?:appreciate it|be grateful) if you(?: could)?|i (?:need|want) you to|(?:can|could|may|might) i ask you to|i(?:'d| would) ask you to|you(?:'d| had)? better(?! not)|do me a favou?r and|(?:would you )?be (?:able to|so kind as to|kind enough to|a (?:dear|love|star) and)|i'd (?:like|love) you to|you(?:'ll| will)? (?:(?:just|also|only|really|probably|possibly) )?(?:have to|need to|(?:must|should|can|will)(?! not)|want to|just|gotta|wanna|might want to)|you'll|you've got to|you(?:'re| are) (?:going to|gonna)|you(?! don't)(?= ${VERB}))`;
const LEAD = `(?:${POLITE}|please|just|also|carefully|slowly|gently|quickly|kindly|simply|maybe|now|only|politely|firmly|lightly|thoroughly|briefly|evenly|finely|loosely|tightly|softly|quietly|immediately|directly|properly|shallow|deep)`;
const INSTRUCTION = `(?:${LEAD}\\s+)*${VERB}`;

// "Deglaze the pan": an unknown word before "the" or "it" is probably a verb,
// unless it is one of these or ends like a noun, an adverb or a past tense.
const NO_VERB = any("i you he she it we they this that these those the a an my your our their his her there here what who where when why how which whose is are was were has have had does did can could would will shall should may might not no yes yeah perhaps even only half all both some any every each at on in with for from of to as but or and so if got gets went said told thanks thank about around almost nearly over under behind still already today tomorrow yesterday tonight like love hate wish hope think guess bet mean saw heard took gave made came because since though than sorry good nice great lovely such quite know knew hey hi hello poor during without inside outside against between among beyond despite maybe past across through along above below beside near towards toward until till unless while onto into off out up down via per plus including again next first second third last much many few mine yours ours theirs luckily other new first many such good little same old great last few long small american high social several young general possible national important big large white second least different certain next public best local human whole political early federal special available economic real sure major necessary full true able common various military strong modern personal short greater private third recent particular basic red dead religious central black single medical difficult simple dark individual foreign similar natural final international fine entire low cold higher industrial hard physical western southern moral bad normal late former christian hot effective beautiful likely blue larger technical fiscal additional wrong wide serious due specific nuclear latter poor easy heavy main democratic french british original professional actual popular happy considerable successful proper older usual obvious annual civil famous greatest deep significant scientific financial green strange previous impossible current aware regular equal catholic broad interesting fresh active primary musical immediate bright standard traditional smaller literary essential vocational nice jewish positive upper middle legal fourth familiar worth sharp responsible historical solid rich principal independent educational willing russian ordinary fair practical gray excellent emotional electronic ancient maximum appropriate substantial capable adequate typical dominant spiritual reasonable brief unusual thick sufficient powerful dramatic internal domestic careful vast friendly constant electric ultimate soft sexual sensitive highest european contemporary complex commercial useful unique roman quick junior critical pale liberal intellectual busy apparent alive afraid vital pure evident tall official inner huge cultural wild unable rural wonderful largest extreme bitter administrative academic flat supreme slight sick safe minor german conventional yellow wooden tiny proud negative fundamental brilliant worse silent impressive creative sorry protestant holy formal remarkable pink numerous northern mere honest fat ideal greek electrical dangerous curious conscious atomic valuable universal superior royal residential relative grand easier dear angry terrible odd lovely extensive expensive continuous characteristic younger unknown raw rapid mental italian external urban regional nineteenth indian golden distinct rare psychological contrary comparable visual prominent permanent legislative japanese intense handsome funny satisfactory neutral latin dependent automatic attractive severe sacred organic mad glad experimental chinese agricultural tremendous sudden stronger primitive outstanding occasional innocent fifth favorite enormous distant definite comfortable native multiple equivalent dirty desirable binomial sympathetic symbolic sad latest accurate worst visible suitable realistic presidential pleasant metropolitan mechanical logical genuine crazy bigger wise violent tragic thermal random precise naval massive inevitable healthy left right next last same opposite");
const NEW_VERB = `(?!${NO_VERB}\\b)(?!\\w*[aeiouy]\\w*(?:(?<!e)ed|ing)\\b|\\w+(?:ly|[^s]s)\\b)[a-z]{2,}(?:-[a-z]+)?`; // "shred" and "swing" are fine
const UNKNOWN = new RegExp(`^${NEW_VERB} (?:the|your|it|them|a|an|these|those|this|some|all|both|out|up|down|off|back|away|onto|into|through|in (?:to|with)|my|his|her|our|their|every|each|(?:with|round|around|under|over|past|along|across|towards|between|behind|as far as|at|for|on) (?:the|your|a|an|his|her|their|that|this))\\b(?!.*\\b(?:is|are|was|were|has|had|looks?|seems?|sounds?|i|we|they)\\b)`, 'i');
const NEXT = `(?:${INSTRUCTION}|${NEW_VERB} (?:gently|slowly|carefully|quickly|firmly|lightly)\\b|${NEW_VERB} (?:the|your|my|his|her|our|their|it|them|me|every|these(?! days\\b)|those|(?:under|round|around|over|past|through|along|towards|across|off|out) (?:the|your))\\b)`; // may start a new step
const PLACE = "(?:(?:on|to) (?:your|the) (?:left|right)|straight ahead|next to|opposite|across from|in front of|at the end of|on the corner|on the \\w+ floor)\\b";

const FILLERS = /(?:^|[,\s]+)(?:uh[- ]huh|mm+[- ]?hm+|u[mh]+|e[rh]+m?|hmm+|(?<!\b(?:do|did|if|as|what|how|don't|didn't|when|that|let|because|once)\s+)you know(?!,? what))\b[,.]*(?=\s|$)/gi;
// "Step one," and "2."
const LABEL_INSIDE = new RegExp(`\\s+(?:step|number)\\s+(?:${NUMBER}|\\d+)\\s+(?=${INSTRUCTION})`, 'gi');
const LABELS = new RegExp(`(?:(?<=^|[.,;:!?]\\s+|\\b(?:and|then)\\s+)(?:step|number)\\s+(?:${NUMBER}|\\d+)\\b[,.:]?|(?<=^|[.,;:!?]\\s+)\\d{1,2}[.)])\\s+(?=[a-z])`, 'gi');
// "by Thursday I need you to finish it": the polite words can stand in the middle.
const POLITE_INSIDE = new RegExp(`^((?:at|on|in|by|before|after|every|when|if|once)\\s[^,]{2,40}?,?)\\s+${POLITE}\\s+(?=${INSTRUCTION})`, 'i');
const NOT_BEFORE_VERB = any("to and or but so then you i we they he she it please just can could will would should must may might do does did don't doesn't didn't can't won't not never always also only let let's help the a an my your his her our their this that these those some any every each no first next last of at on in by for with from into if when while before after until who which what how where why is are was were be been im i'm him me us");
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
const CORRECTION = new RegExp(`[\\s,.;!?-]*(?:\\b(?:(?:oh|wait|actually|sorry)[, ]+)*(?:no[, ]+(?:wait|sorry|actually|i mean|hang on|make that)|oh,? no(?=,)(?:, (?:it|that|he|she|they|there)\\S* [^,.!?]*(?=,))?|(?<=,\\s*)no, (?:it|that|he|she|they|there|we)(?:'\\S+)? [^,.!?]*(?=,)|(?<=,\\s*)(?:no|hang on|hold on)(?=,)|^no(?=,)|(?:or )?no(?=, not\\b)|(?<!yes )or no\\b|(?:or |no,? )*(?:on second thoughts?|you know what)\\b(?=,)|or better(?: still| yet)?(?=,)|(?:no,? )?i tell a lie|my mistake|(?<=,\\s*)correction|(?<=,\\s*)no(?= every\\b)|(?:actually|sorry|wait)[, ]+no|i mean|i meant|make (?:it|that)(?=\\s+(?:${NUMBER}\\b|\\d|(?:mon|tues|wednes|thurs|fri|satur|sun)day))|make that|scratch that|forget that|(?<=\\S[,.\\s]+)(?<!\\b(?:say|says|said|saying) )sorry|(?<=\\S,\\s*)(?:actually|or rather))\\b[\\s,.]*)+`, 'gi');

// "Oh, hang on, they've changed it. Get on at platform six.": the next instruction corrects the one before.
const CHANGED = new RegExp(`(?:^|(?<=[.!?]\\s))(?:(?:oh|ah|no|sorry)[, ]+)*(?:(?:hang on|hold on|my mistake|oh,? wait)\\b[^.!?]*|(?:oh|ah),? no\\b[^.!?]*|no,? (?:too|not|that|it|he|she|they|there)\\b[^.!?]*|wait, (?:it|that|they|i|the|there|we)\\b[^.!?]*|(?:they|it|that|i)(?:'ve| have|'s| has| was| got)?\\s[^.!?]*\\b(?:changed|wrong|mistaken)\\b[^.!?]*)[.!]\\s+(?=${INSTRUCTION})`, 'gi');
// "You'll thank me later", "you never know": what will happen, not what to do
const PROMISE = /(^|[.!?,]\s+)(?:(?:but|and|because) )?you(?:(?:'ll| will) (?:have (?!to\b)|thank|love|like|enjoy|regret|notice|feel|be (?!turning|going|taking|looking)|never|only|sleep|wish|get (?:a|an|used|the|better|more|there|it)\b|smell|hear)| (?:always|never|still|really|look|made|seem|used)\b|(?='?\s?[^.!?]*\b(?:all day|all sorts of|as (?:many|much) as you (?:like|want)|in here(?=[.!]))\b)| should (?:hear|see|have)\b| (?:can|could) (?:see|hear|smell|feel|tell|touch|barely|hardly|almost|only)\b|(?: just)? never\b)[^.!?]*(?:[.!?]+\s*|$)/gi;
// "My gran always said, eat up": somebody else's words
const QUOTED = /(?:\b(?:(?:they|everyone|everybody|people) (?:all )?(?:said|told)|always (?:says|said|told|used to)|would always say|used to (?:say|shout|tell|yell)|always used to|ever said|keeps? (?:telling|saying)|says to me|what they say|the instructions? (?:said|says))\b|^(?:in the old days|back then|when i was|every (?:summer|winter|year|christmas)|in my (?:first|last|old)|first (?:we|i|he|she|they)'d)\b)/i;
const START = new RegExp(`^(?:(?:okay|ok|so|well|and|but|oh|yeah|yes|by the way|right(?=,| (?:so|then|now)\\b| ${SURE} (?:the|your)\\b)|alright|all right|hey|hi|anyway|honestly|basically|actually|obviously|look(?=,)|listen(?=,)|now|just|please|also|plus|maybe|first of all|first(?! (?:left|right|floor|door|street|exit|aisle|aid|thing|one)\\b)|firstly|secondly|thirdly|second(?=,)|third(?=,)|then|next(?! (?:to|left|right)\\b)|after that|afterwards|finally|lastly|the way (?:(?:you|we|to|it|this|that)\\b[^,.!?]{0,30}?) is(?= (?:to|you|that you)\\b)(?: to| that you| you)?|(?:what (?:i'd|i would|you) (?:do|want to do|need to do)|all you (?:need|have|want|'ve got) to do|the (?:first|next|last|best|only|main) thing(?: (?:to do|you do))?) is(?: to)?|${POLITE})(?![\\w'])[,\\s]*)+`, 'i');
const END = /(?:,\s+(?:love|dear|darling|mate|honey|sweetheart|pal|buddy|sir|madam|guys|everyone|everybody|folks|mind)|,?\s+(?:okay|ok|alright|all right|got it|yeah|please|thanks|thank you|will you|if you can|by the way|would you|could you|can you|won't you|and|(?<!\b(?:by|until|since|before)\s+)then|so|but|or|(?<=, )right(?=\?)))*[\s,.;!?]*$/i;
// "If the light is red, wait" is one step.
const END_TAG = /\b(?:okay|ok|please|will you|would you|could you|can you|won't you|right|yeah|alright)$/i;
const CONDITION = /^(?:where (?:the|you|it)\b(?!.*\?)|should (?:the|your|you|it|they|he|she|any\w*|there)\b(?=.*,)|to (?!the\b|your\b|my\b|a\b|be\b|be honest|tell you)\w+ [^,]+(?=,|$)|if|when|before|after|once|while|until|unless|as soon as|as long as|every time|whatever|whenever|wherever)\b/i;

// What is an instruction, and what is chat?
const ENGLISH = /\b(?:\w+'(?:re|ll|ve|t)|someone|needs|like|him|she's|he's|just|the|and|you|your|it|it's|to|my|please|they|she|this|that|have|had|how|yeah|yes|no|hi|hello|hey|thanks|thank|love|nice|good|great|lovely|sorry|i|i'm|i'll|he|what|where|when|does|did|don't|could|would|should|there|from|with|for|about|been|give|because|we|we're|we've|our|not|right|which|who|isn't|by the way|okay|his|than|more|of|at|is|are|used|people|nobody|everybody|their)\b/i;
// These leave no doubt: other languages do not have them.
const SURELY_ENGLISH = /\b(?:the|and|you|your|it's|please|they|this|that|with|what|where|don't|because|there|would|should)\b/i;
const CHAT = /^(?:even (?:the|these|those|my|your)\b|welcome (?:aboard|back|to|home|everyone)\b|interesting\b|imagine\b|don't (?:laugh|ask me|get me started)\b|keep dreaming|trust (?:my|your) luck|stop me if\b|call me (?:old|crazy|mad|silly|picky)|take (?:my|our|your) \w+(?: \w+)?, for example|come on\b|thank you\b|by the look|in the end\b|look before you|mind the gap$|there's\b|here's\b|bless (?:her|him|them|it)\b|believe (?:it or not|me)\b|would you believe\b|mind$|never (?:before|after|again|in|at|on|ever|once|any)\b|\w+'s (?:\w+ing|got|been|not|always|never)\b|(?:who|why)(?:'d|'s|'ll)?\b|otherwise\b|or else\b|(?:nobody|everybody|everyone|someone|somebody|no one)(?:'s)?\b|\w+ (?:minutes|hours|days|weeks|months|years) (?:a|of|ago|later)\b|excuse (?:me|my)\b|pardon\b|bless you\b|trust me\b|forgive me\b|depends?\b|fancy (?:that|a|an|some)\b|look (?:so|very|really|a bit|like|tired|great|good|nice|lovely|amazing|pale|happy|sad|well|different|busy|worried)\b|have (?:so|such|a lot|lots|plenty|no|more|enough|a great|a good|a lovely)\b|(?:do|don't|have|be) (?:you|i|we|they)\b|don't (?:know|think|worry|mention it|mind)\b|let me (?!know\b)|let's (?:see|say)\b|see you\b|take care$|come on$|mind you\b|never mind|(?:hang|hold) on\b(?! to\b)|.* and (?:they|he|she|it)(?:'ll| will)? never\b|.*, nothing$|look at (?:that|you|him|her)\b|have (?:fun|an? (?:nice|good|great|lovely|safe))\b|tell me about it|keep the change|get well|give me an? (?:minute|second|sec|moment|break)|keep it up|take your time|run that by|say (?:what|that|it)? ?(?:again|you like)|say no more|never (?:said|saw|heard|had|been|thought)\b|always (?:said|was|been|had|wanted)\b)/i;
const DIRECTION = /^(?!(?:it's|it is) (?:just )?like\b)(?!.*\b(?:nothing|any|much|many|none|anything|something)\b.*\bleft$)(?!.*\w{2}ed (?:down|up|out|off|into)\b)(?!(?:i|we|he|she|they|my|our|his|her)\b)(?!.*\b(?:was|were|had|did|(?:has|have) \w+(?:ed|en))\b).*(?:\b(?:on|to) (?:your|the) (?:left|right)\b|\b(?:left|right|straight ahead|straight on)$|\b(?:next to|opposite|across from|at the end of|on the corner|on the \w+ floor)\b|^(?:it's|it is|it'll be) the (?:first|second|third|fourth|fifth|next|last)\b)|^(?:straight|left|right|past|up|down|through|across) (?:on|ahead|at|the|after|over)\b/i;
// "The entrance is behind the car park": where to go
const WHERE = /^(?:the|your|my) (?:\w+ )?(?:entrance|machine|lifts|escalators?|counter|till|box|cupboard|bin|exit|door|gate|lift|elevator|stairs|toilets?|bathroom|office|shop|station|stop|desk|reception|studio|room|classroom|flat|apartment|clinic|surgery|café|cafe|restaurant|hotel|museum|library|pool|gym|platform|kitchen|garage|shed|garden|hall|theatre|pharmacy|bakery|bank|post office|museum|school|church|path|ticket machine|parking|car park|house|building|key|keys|switch|button)(?: is| are|'s) (?:just |right )?(?:beyond|beside|behind|in front of|above|below|under|inside|outside|near|between|around|past|before|after|by|upstairs|downstairs)\b/i;
const EXCLAIMED = /^(?:ah|oh|aha|wow|hmm?|ooh|ha|okay|ok|yeah|right|sure|cool|great|exactly|look|listen|see|really|brilliant|perfect|lovely|nice|absolutely|definitely|indeed|congratulations|well done|no way|good (?:idea|point|luck|morning|evening|night)|never mind|not bad|fair enough|of course)$/i;
const AMOUNT = new RegExp(`^(?:${NUMBER}|\\d+)(?: more)? (?:sets?|reps?|rounds?|laps?|times)\\b`, 'i');
// "You mustn't get it wet", "No need to knock"
const FORBIDDEN = new RegExp(`^(?:you (?:mustn't|can't|cannot|shouldn't|needn't|(?:must|should) not) ${VERB}|you don't (?:need|have) to\\b(?!.*\\bor anything$)|no (?:need to|(?!peeking|cheating|kidding|joking)\\w+ing)\\b)`, 'i');
const LOOSE = new RegExp(`^(?:${LEAD}\\s+)*(?:${SURE}|${MAYBE}|${THING}|cycle (?:to|along|over|past|through|across|back|home|down|up|around|round)|saw (?:along|through|off)|saw (?:the|it|them|this|that)\\b(?: \\w+){0,3}? in (?:half|two)|key in|spoon (?:in|on|over)|slow down|jack up|(?:step|brush|back|move) (?:away|back|aside|off)|hold on to|(?:feel|look|search|reach|listen) for|clear (?:up|out|away|off)|thin out|fork (?:left|right)|row (?:faster|slower|harder|across|towards|back)|rock (?:from|back|gently)|round (?:up|down))\\b(?!['-]|\\s+(?:is|are|was|were|has|had)\\b)`, 'i');
// "At the lights turn left"
const PLACED = new RegExp(`^(?:at|on|in|with|from|by|for|using|to|every|twice|once)\\s(?!.*\\b(?:i|we|he|she|they|was|were)\\b).*?(?:(?<!(?:n't|\\bnot|\\bcould|\\bwould|\\bdid)\\s+)\\b${INSTRUCTION}|\\s${NEW_VERB} (?:them|your|it(?: (?:dry|up|down|in|on|off|out|to|with|for|until|and)\\b|$)))`, 'i');

function isInstruction(step) {
  if (CHAT.test(step)) return false;
  if (CONDITION.test(step)) {
    const main = step.match(/,\s*(.+)$/)?.[1].replace(START, '');
    return main ? isInstruction(main) : new RegExp(`^(?!.*\\b(?:i|we|he|she|they) ).*\\s${INSTRUCTION}`, 'i').test(step);
  }
  return [LOOSE, FORBIDDEN, DIRECTION, WHERE, AMOUNT, PLACED, UNKNOWN].some((rule) => rule.test(step));
}

const LAST_AND = new RegExp(`\\s+and\\s+(?=${INSTRUCTION})(?!.*\\sand\\s)`, 'i');
// "Would you mind closing the door?" is "Close the door".
const MIND = /\b(?:(?:would|do) you mind|how about|what about) (?:please |just )*(\w+)ing\b/gi;
const base = (_, stem) => [stem, `${stem}e`, stem.slice(0, -1)].find((verb) => LOOSE.test(verb)) ?? stem;

const capital = (text) => text && text[0].toUpperCase() + text.slice(1);
const KINDS = [
  new RegExp(`\\b(?:${NUMBER}(?:[ -]${NUMBER})*|\\d[\\d.:,]*)(?![\\w])`, 'gi'),
  /\b(?:left|right|straight(?: on| ahead)?)\b/gi,
  /\b(?:first|second|third|fourth|fifth|sixth|next|last)\b/gi,
  /\b(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|tonight\b/gi,
];

const singular = (word) => word.toLowerCase().replace(/(?<=ch|sh|x|ss)es$|s$/, '');
const BEFORE_NOUN = /^(?:against|between|at|in|on|by|for|to|with|from|into|onto|under|over|behind|near|beside|next|after|before|until|till)$/i;
const ALIKE = [
  /^(?:\w{2,}er|less|more|worse)$/i,
  /^(?:black|white|gr[ea]y|red|blue|green|yellow|orange|purple|pink|brown|beige|silver|gold|cream|navy)$/i,
  /^(?:big|small|large|medium|short|long|high|low|hot|cold|warm|cool|open|closed|on|off|up|down|in|out|inside|outside|upstairs|downstairs|slowly|quickly|loud|quiet|dry|wet|thick|thin)$/i,
];

/** "Take the first right" + "the second right" = "Take the second right". Null if it does not fit. */
function mend(step, better) {
  const words = better.split(' ');
  const last = (word) => [...step.matchAll(new RegExp(`(?<![\\w'])${word.replace(/[^\w']/g, '\\$&')}(?![\\w'])`, 'gi'))].at(-1);
  for (const kind of KINDS) {
    const old = [...step.matchAll(kind)].at(-1);
    const now = better.match(kind)?.[0];
    if (old && now && better.toLowerCase().startsWith(now.toLowerCase())) {
      // "fifty euros to Femke" + "sixty euros" = "sixty euros to Femke"
      const unit = better.slice(now.length).trim();
      const after = step.slice(old.index + old[0].length);
      const rest = better.length > now.length ? (unit && after.trim().toLowerCase().startsWith(`${unit.toLowerCase()} `) ? after.trim().slice(unit.length) : '') : after;
      return step.slice(0, old.index) + better + rest;
    }
  }
  // "at Victoria" + "Pimlico"
  if (words.length === 1 && /\b(?:at|in|to|on|for|with|by) \S+$/i.test(step)) return step.replace(/\S+$/, better);
  // "Make the logo bigger" + "smaller", "Paint the door grey" + "black"
  if (words.length === 1 && !last(words[0]) && ALIKE.some((kind) => kind.test(better) && kind.test(step.split(' ').at(-1)))) return step.replace(/\S+$/, better);
  const was = step.split(' ');
  // "up the hill" + "down the hill", "a window seat" + "an aisle seat", "to an hour" + "half an hour"
  let same = 0;
  while (same < words.length - 1 && same < was.length - 1 && singular(words.at(-1 - same)) === singular(was.at(-1 - same))) same += 1;
  if (same) {
    let cut = was.length - same;
    let prep = false;
    for (let k = words.length - same; k > 0 && cut > 1 && (BEFORE_NOUN.test(words[k - 1]) || !BEFORE_NOUN.test(was[cut - 1])); k -= 1) {
      cut -= 1;
      prep ||= BEFORE_NOUN.test(was[cut]);
    }
    if (cut > 1 && !prep && BEFORE_NOUN.test(words[0]) && BEFORE_NOUN.test(was[cut - 1])) cut -= 1;
    return [...was.slice(0, cut), ...words].join(' ');
  }
  // "by the piano" + "on the terrace"
  if (words.length > 1 && BEFORE_NOUN.test(words[0]) && !last(words[0])) {
    const cut = was.findLastIndex((word) => BEFORE_NOUN.test(word));
    if (cut > 1) return [...was.slice(0, cut), ...words].join(' ');
  }
  const from = (words.length > 2 && last(words.slice(0, 2).join(' '))) || last(words[0]);
  const until = last(words.at(-1));
  if (from) return step.slice(0, from.index) + better + (until && until.index > from.index ? step.slice(until.index + until[0].length) : '');
  return until ? step.slice(0, until.index) + better + step.slice(until.index + until[0].length) : null;
}

const MOVING = /^(?:go|turn|take|walk|head|keep|continue|cross|follow)$/i;
const verbOf = (step) => step.replace(/^(?:don't|do not|never|always)\s+/i, '').split(/[\s,]/)[0].toLowerCase();
const sameAction = (a, b) => verbOf(a) === verbOf(b) || (MOVING.test(verbOf(a)) && MOVING.test(verbOf(b)));

/** "Paint the fence white" + "paint it grey" = "Paint the fence grey". Null if it is not that. */
function mendIt(step, better) {
  // "Rewind the video" + "pause it" = "Pause the video"
  const [, thing] = step.match(/^\w+ ((?:the|your|my|his|her|our|their) \S+)$/i) ?? [];
  if (thing && /^\w+ (?:it|them)$/i.test(better)) return `${capital(better.split(' ')[0])} ${thing}`;
  // "Recite the poem from memory" + "read it from the board" = "Read the poem from the board"
  const [, what] = step.match(/^\w+ ((?:the|your|my|his|her|our|their) (?:\S+ ){0,2}?\S+?)(?= (?:at|in|on|by|for|to|with|from|into|onto|under|over|behind|near)\b|$)/i) ?? [];
  const other = better.match(/^(\w+) (?:it|them)(?= (?:from|with|in|on|to|at|by)\b|$)/i);
  if (what && other && other[1].toLowerCase() !== verbOf(step)) return capital(better.replace(/ (?:it|them)\b/i, ` ${what}`));
  // "Pay the plumber today" + "pay him on Monday" = "Pay the plumber on Monday"
  const WHEN = '(?:today|tomorrow|tonight|now|this \\w+|(?:on|next) \\w+day)';
  const [, who] = step.match(new RegExp(`^\\w+ ((?:the|your|my|his|her|our|their) \\S+) ${WHEN}$`, 'i')) ?? [];
  const [, act, when] = better.match(new RegExp(`^(\\w+) (?:him|her|it|them) (${WHEN})$`, 'i')) ?? [];
  if (who && act?.toLowerCase() === verbOf(step)) return `${capital(act)} ${who} ${when}`;
  // "Appoint Lucia as leader" + "appoint Kwame" = "Appoint Kwame as leader"
  const [, verb, rest] = step.match(/^(\w+) [A-Z]\w+ ((?:as|to|for|at|about|in|on|with|the|your|my|his|her|that) .+)$/) ?? [];
  if (verb && /^\w+ [A-Z]\w+$/.test(better) && better.toLowerCase().startsWith(`${verb.toLowerCase()} `)) return `${capital(better)} ${rest}`;
  const said = better.match(/^(\w+) (?:it|them) (.+?)(?: instead)?$/i);
  return said && verbOf(step) === said[1].toLowerCase() && !/^\w+ (?:it|them)\b/i.test(step) ? mend(step, said[2]) : null;
}

/** Which step does a correction mean? The last one, unless one just before it is much more like it. */
function wrongStep(steps, done, better) {
  const said = better.toLowerCase().split(' ');
  const like = (step) => (verbOf(step) === said[0] ? step.toLowerCase().split(' ').filter((w) => said.includes(w)).length : 0);
  let best = steps.length - 1;
  for (let i = best - 1; i >= Math.max(done, best - 2); i -= 1) if (like(steps[i]) > like(steps[best]) + 1) best = i;
  return best;
}

// ---- Several steps in one breath: "sand the edges wipe off the dust and paint them" ----
const words = (list) => new RegExp(`^${any(list)}$`, 'i');
const A_VERB = new RegExp(`^(?:${SURE}|${MAYBE}|${THING}|lower)$`, 'i');
// These verbs are often other words too ("the left turn"), so they need more behind them.
const MIXED = words('spray pedal turn walk run knock ring open close shut press put cut boil heat sprinkle spread drain call check cross pass start switch set empty read count wash rinse plug tap exit drop lock lower ride head use slide stand come print swallow stretch twist rub scrub sweep blend lean jump hurry return never always drink sand polish paint drill hammer pack water trim dust iron top wake book finish crack mind crush log beat thaw lay reply squat register correct promise toss drizzle dim sleep crouch approach compost grease separate groom knit harvest chuck delegate except overcome rid open close shut back clear');
const ONLY_VERB = new RegExp(`^(?!${MIXED.source.slice(1, -1)}$)${SURE}$`, 'i');
const ADJECTIVE = words('other new first many such own good little same old great last few long small american high social several young general possible national important big large white second least different certain next public best local human whole political early federal special available economic open real free present sure major necessary full true able common various military strong modern personal clear short greater private third recent particular basic red dead religious central black single complete medical difficult simple dark individual foreign similar natural final international fine entire low cold higher industrial ready hard physical western southern moral bad normal late former christian hot effective beautiful likely blue larger technical fiscal additional wrong wide serious due specific nuclear latter poor direct easy lower heavy main democratic french british original professional actual popular happy considerable successful proper older usual obvious annual civil thin famous greatest deep significant scientific financial green strange previous impossible current aware regular equal catholic broad interesting fresh active primary musical immediate bright standard traditional smaller literary essential vocational nice jewish positive upper middle legal fourth familiar worth sharp responsible historical solid rich principal independent educational willing russian ordinary fair sweet practical initial gray excellent emotional electronic ancient maximum appropriate substantial capable adequate typical separate quiet dominant warm spiritual reasonable empty brief unusual thick sufficient powerful narrow dramatic internal domestic careful vast friendly constant electric ultimate soft sexual sensitive highest european contemporary complex commercial useful unique roman quick perfect junior critical pale liberal intellectual busy apparent alive afraid vital pure evident tall official inner huge cultural wild unable rural wonderful largest extreme dry bitter administrative academic flat supreme slight sick safe minor german conventional yellow wooden tiny proud negative fundamental cool brilliant worse slow silent impressive creative sorry protestant holy formal extra clean wet remarkable pink numerous northern mere honest fat ideal greek electrical dangerous curious conscious atomic valuable universal superior royal residential relative grand easier dear angry terrible odd lovely extensive expensive continuous characteristic younger unknown raw rapid mental italian external blind urban regional prime nineteenth indian golden distinct rare psychological loose contrary comparable visual rough prominent permanent legislative japanese intense handsome funny correct satisfactory neutral latin dependent automatic attractive severe sacred organic mad glad experimental double chinese agricultural tremendous sudden stronger steady primitive plain outstanding occasional innocent fifth favorite enormous distant definite comfortable tough smooth native multiple equivalent dirty desirable binomial sympathetic symbolic sad latest accurate worst visible suitable realistic presidential pleasant metropolitan mechanical logical genuine crazy bigger wise violent tragic thermal random precise naval massive inevitable healthy left right next last own same opposite spare');
const DETERMINER = words('the a an your my his her our their this that these those some any each every no');
const PRONOUN = words('it them me him us everything everyone something yourself');
const A_NUMBER = new RegExp(`^(?:${NUMBER}|\\d+)$`, 'i');
const PARTICLE = words('up down off out on in over back away round around through along across');
const PREPOSITION = words('at to for by under behind with past into onto between from towards until next beside opposite near before after against');
const HOW = /^(?:\w{2,}ly|early|late|again|hard|fast|twice|once|left|right|straight|outside|inside|home|upstairs|downstairs|uphill|downhill)$/i;
const BLOCKED = new RegExp(`^${NOT_BEFORE_VERB}$`, 'i');
const TELLING = words('make let help watch see hear remember tell ask remind say ensure have get show give');
// "the bus stop", "a phone call", "the light switch": one thing, not a verb
const COMPOUND = /^(?:cat|bus|tram|train|taxi|coach|light|power|phone|video|door|car|cycle|bike|foot|dish|hair|tooth|paint|tea|coffee|water|hand|wall|desk|window|shower|dog|bath|floor|table|fire|key|time|parking|cash|check|night|day|ski|bar|book|post|toilet|kitchen|garden|swimming|sports|credit|gift|birthday|shopping) (?:litter|food|stop|station|switch|call|lock|handle|park|path|brush|rack|wash|guard|post|board|light|lamp|mat|towel|pool|centre|card|list|bar|tap|pump|filter|mark|top|plug|run|walk|lift|line|order|shelf|tie|dryer|drill|exit|train|shift|break|cover|plant|hose|point|rest|wrap|book|desk|bag|box|cup|bin|bell)$/i;

/** Puts a ";" where a new instruction starts without a comma or "and". bold: nothing in the sentence has punctuation. */
function breathe(sentence, bold) {
  const list = sentence.split(' ');
  const lead = sentence.match(START)?.[0].trim();
  let start = lead ? lead.split(/\s+/).length : 0;
  const at = (i) => (list[i] ?? '').replace(/[^\w'-]/g, '');
  const small = (i) => [DETERMINER, PRONOUN, A_NUMBER, PARTICLE, PREPOSITION].some((kind) => kind.test(at(i)));
  const canBe = (i) => (A_VERB.test(at(i)) && !small(i)) || (bold && new RegExp(`^${NEW_VERB}$`, 'i').test(at(i)) && !ADJECTIVE.test(at(i)) && !small(i));
  if (/^(?:do|have|be)$/i.test(at(start)) && /^(?:i|you|we|they)$/i.test(at(start + 1))) return sentence;
  if (!canBe(start) || !at(start + 1) || CONDITION.test(at(start))) return sentence;
  const thing = (i) => DETERMINER.test(at(i)) || PRONOUN.test(at(i)) || A_NUMBER.test(at(i));
  const starts = (i) => {
    if (!canBe(i) || !at(i + 1) || /^(?:is|are|was|were|of|has|had|and|or|that|which|who|where)$/i.test(at(i + 1))) return false;
    if (/^forward$/i.test(at(i)) && /^an?$/i.test(at(i + 1))) return false; // "set your watch forward an hour"
    if (ONLY_VERB.test(at(i))) return true;
    if (thing(i + 1)) return A_VERB.test(at(i)) || !TELLING.test(at(start));
    if (!bold || !A_VERB.test(at(i))) return bold && PARTICLE.test(at(i + 1)) && thing(i + 2);
    return PARTICLE.test(at(i + 1)) || PREPOSITION.test(at(i + 1)) || HOW.test(at(i + 1));
  };
  const opens = (i) => DETERMINER.test(at(i)) || A_NUMBER.test(at(i));
  let inThing = opens(start + 1);
  let found = false;
  for (let i = start + 2; i < list.length; i += 1) {
    if (/^(?:if|when|while|until|till|because|before|after|unless|that|which|who|where|what|how|so)$/i.test(at(i)) && !thing(i + 1) && !/^(?:left|right)$/i.test(at(i - 1))) break;
    const telling = TELLING.test(at(start)) && !/^get (?:on|off|in|out|up|down)$/i.test(`${at(start)} ${at(start + 1)}`);
    if (/^and$/i.test(at(i)) && found && bold && canBe(i + 1) && (thing(i + 2) || PARTICLE.test(at(i + 2)) || PREPOSITION.test(at(i + 2)) || HOW.test(at(i + 2)) || ONLY_VERB.test(at(i + 1)))) {
      list[i] = ';';
      start = i + 1;
      i = start + 1;
      inThing = opens(i);
    } else if (!inThing && !telling && !BLOCKED.test(at(i - 1)) && !/^and$/i.test(at(i - 2)) && !/[,;:]$/.test(list[i - 1]) && !COMPOUND.test(`${at(i - 1)} ${at(i)}`) && starts(i)) {
      list[i - 1] += ';';
      start = i;
      i = start + 1;
      inThing = opens(i);
      found = true;
    } else if (DETERMINER.test(at(i)) || A_NUMBER.test(at(i))) inThing = true;
    else if (inThing && !ADJECTIVE.test(at(i))) inThing = false;
  }
  return list.join(' ').replace(/ ; /g, '; ');
}
const breathing = (text) => text.replace(/[^.!?;,]+/g, (part, from) => {
  const sentence = text.slice(0, from).match(/[^.!?;]*$/)[0] + text.slice(from).match(/^[^.!?;]*/)[0];
  const [, space, said] = part.match(/^(\s*)(.*)$/s);
  return space + breathe(said, !sentence.trim().replace(START, '').includes(',') && !/[.!?;]/.test(text[from + part.length] ?? ''));
});

/**
 * Adds the instructions in a text to a list of steps. Steps before "done" stay as they are.
 * In a language it does not know, everything becomes a step. spokeEnglish: the talk just before was English.
 */
function addSteps(old, done, text, spokeEnglish) {
  const steps = [...old];
  const tidy = text.replace(/\u2019/g, "'").replace(/, (?:um+|uh+|er+m?), (?=(?:by|at|near|behind|under|beside|next to|on|in) (?:the|your|my)\b[^,]*$)/gi, ' ').replace(FILLERS, (filler) => (/^\s*,/.test(filler) ? ',' : '')).replace(/\b(and|but|or),(?=\s)/gi, '$1').trim().replace(MIND, base)
    .replace(CHANGED, 'no, wait, ').replace(PROMISE, '$1').replace(LABEL_INSIDE, '. ').replace(LABELS, '').replace(/[^.!?]+[.!?]*/g, (said) => (QUOTED.test(said.trim()) ? '' : said));
  if (!tidy) return steps;
  const isEnglish = spokeEnglish || CHAT.test(tidy) || ENGLISH.test(tidy);
  (isEnglish ? breathing(tidy) : tidy).split(CORRECTION).forEach((all, nth) => {
    const piece = nth ? all.replace(/^\s*not [^,.!?]+,\s*/i, '') : all;
    const parts = piece.trim().split(SPLIT);
    let listed = 0; // steps so far in this sentence
    let aboutOthers = false;
    let told = false;
    let atStart = true; // nothing of this sentence was used yet
    let open = ''; // "If the light is red": the instruction still has to come
    for (let i = 0; i < parts.length; i += 2) {
      // "Do this first, and then that": the order is clear without the word
      const raw = parts[i].replace(END, '').replace(/\bthen\b/i.test(parts[i + 1] ?? '') ? /(?<!\b(?:at|the|your|my|me))\s+first$/i : /$^/, '').trim();
      const part = open ? `${open}${/^,/.test(parts[i - 1]) ? ', ' : parts[i - 1]}${raw}` : raw.replace(START, '').replace(POLITE_INSIDE, '$1 ');
      open = '';
      // "Water the bonsai. Oh, wait, it's plastic! Never mind."
      if (/^(?:never mind|forget it)$/i.test(part) && steps.length > old.length && /\b(?:wait|no|actually)\b/i.test(tidy)) { steps.pop(); continue; }
      if (!/[\p{L}\p{N}]/u.test(part) || EXCLAIMED.test(part)) continue;
      if ((CONDITION.test(part) || (/^should \w/i.test(part) && /^,/.test(parts[i + 1] ?? ''))) && !part.includes(',') && parts[i + 1] && !/[.!?;]/.test(parts[i + 1])) { open = part; continue; }
      // "Do this, do that and sign it": the last "and" of a list is a new step too.
      const inList = listed && /^,/.test(parts[i - 1]) && !/^,/.test(parts[i + 1] ?? '') && !CONDITION.test(part);
      const [first, final] = inList ? part.split(LAST_AND) : [part];
      const step = capital(first.replace(/, (?:it's|it is|that's|there's|they're|he's|she's) (?!\w+ or \w+$)(?!(?:on|at|in|to|by|next|just|the|right|behind|opposite)\b)[^,]*$/i, ''));
      // "I washed it and put it away" is a story.
      const story = isEnglish && aboutOthers && (/^,?\s+and\s+$/i.test(parts[i - 1] ?? '') || (told && /^,/.test(parts[i - 1] ?? '')));
      told = story ? told : /^(?:i|we|he|she|they) \w{2,}ed\b/i.test(part); // "She peeled the oranges, cut the cake"
      aboutOthers = story || (/^(?:i|we|he|she|they)\b/i.test(part) && !isInstruction(part));
      const echo = /^\?/.test(parts[i + 1] ?? '') && LOOSE.test(raw) && !new RegExp(`^(?:.*\\b(?:so|and|okay|please)\\b.*|${LEAD}\\b.*)$`, 'i').test(raw) && !/, \w+$/.test(parts[i]) && !END_TAG.test(parts[i]);
      const wanted = !isEnglish || (!story && !echo && isInstruction(part));
      const wrong = nth && atStart && steps.length > done ? wrongStep(steps, done, part) : -1;
      atStart = false;
      const before = wrong >= 0 ? steps[wrong] : null;
      const sameIf = before && CONDITION.test(part) && part.toLowerCase().startsWith(before.toLowerCase().split(',')[0]);
      const itself = steps.length > done && (before || / instead$/i.test(part)) ? mendIt(before ?? steps.at(-1), part) : null;
      if (itself) steps[before ? wrong : steps.length - 1] = itself;
      else if (sameIf) steps[wrong] = step;
      else if (before && !(wanted && LOOSE.test(part))) {
        const mended = mend(before, part);
        if (mended) steps[wrong] = mended;
        else if (steps.length > old.length) steps[wrong] = `${before}, no, ${part}`;
      } else if (before && (sameAction(before, step) || steps.length > old.length)) steps[wrong] = step; // "hammer in, no wait, screw in"
      else if (wanted && steps.at(-1)?.toLowerCase() !== step.toLowerCase()) steps.push(step);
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
