import type { TranslatedText } from '@raylinea/contracts';
import type { CardFrame, LegFrame, RoofMaterial } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { type CodeWindFigures, codeWindSentence } from './studio-code-wind';
import { studioSteelAskWords } from './studio-steel-ask';
import { studioSteelCardWords } from './studio-steel-card';
import { studioSteelFollowWords } from './studio-steel-follow';
import { studioSteelLegsWords } from './studio-steel-legs';
import { studioSteelNotesWords } from './studio-steel-notes';
import { studioSteelPartsWords } from './studio-steel-parts';
import { studioSteelRailsWords } from './studio-steel-rails';
import { studioSteelRoofsWords } from './studio-steel-roofs';
import { studioSteelRowsWords } from './studio-steel-rows';
import { studioSteelSizesWords } from './studio-steel-sizes';
import { studioSteelTapsWords } from './studio-steel-taps';
import { studioSteelViewsWords } from './studio-steel-views';
import { studioSteelWalksWords } from './studio-steel-walks';

type T = Translator['t'];

/**
 * The Structure step: its first card, its bar at rest, and the lines it says while it
 * has no steel. A section's name (C 70 × 40 × 15 × 2.0), mm, kg and a code's name (MNRE) are never
 * translated; never a word that says strong, safe, enough or passed.
 *
 * One word per thing, in every steel and weather line (`studio-steel-*.ts`, `studio-weather.ts`) and
 * its Hindi and Marathi in the catalogs. English names each part once (`steelPartWord`); a frame by
 * its name alone ("Cable frame", "Rail-less"); the code's wind is "the code wind".
 *
 * | English          | Hindi                                   | Marathi                                  |
 * | ---------------- | --------------------------------------- | ---------------------------------------- |
 * | leg              | पाया · पाये · पायों; never लेग, पैर, टांग    | पाय · पायाला · पायांचे; never पाया, लेग, फूट  |
 * | foot (a leg's)   | आधार · आधारों; never पैर, पाया             | आधार · आधारावर; never पाय, पाया, पायथा     |
 * | row (of panels)  | पंक्ति · पंक्तियाँ; never रो, कतार           | रांग · रांगा; never ओळ                      |
 * | line (of legs)   | पायों की लाइन · लाइनें; never पंक्ति          | पायांची ओळ · ओळी; never रांग               |
 * | bar              | छड़ · छड़ें · छड़ों; never बार, पट्टी, सरिया     | बार; never पट्टी, सळई, दांडा                |
 * | purlin           | पर्लिन · पर्लिनों                           | पर्लिन                                    |
 * | rafter           | राफ्टर · राफ्टरों                            | राफ्टर; never रॅफ्टर                       |
 * | brace            | ब्रेस                                     | ब्रेस                                     |
 * | block            | ब्लॉक · ब्लॉकों                            | ब्लॉक                                     |
 * | rail (panels')   | रेल                                      | रेल                                       |
 * | rail (walkway's) | रेलिंग                                    | रेलिंग                                     |
 * | the code wind    | कोड की हवा                               | कोडचा वारा                                 |
 *
 * A person's own foot ("breaks under a foot") is said without the leg's or the foot's word. The unit
 * foot (ft) stays फ़ुट / फूट.
 */
const FRAME: Readonly<Record<LegFrame | 'weights', { id: string }>> = {
  channel: /*i18n*/ { id: 'C section' },
  strut: /*i18n*/ { id: 'Slotted strut' },
  tube: /*i18n*/ { id: 'Square tube' },
  weights: /*i18n*/ { id: 'Frame on weights' },
};

const CARD = {
  title: /*i18n*/ { id: '{count, plural, one {Steel for # panel} other {Steel for # panels}}' },
  legs: /*i18n*/ { id: '{count, plural, one {# leg} other {# legs}}' },
  rails: /*i18n*/ { id: '{count, plural, one {# rail} other {# rails}}' },
  brackets: /*i18n*/ { id: '{count, plural, one {# bracket} other {# brackets}}' },
  seamClamps: /*i18n*/ { id: '{count, plural, one {# seam clamp} other {# seam clamps}}' },
  lightest: /*i18n*/ { id: 'Lightest' },
  lightestMeets: /*i18n*/ { id: 'Lightest that meets {code}' },
  which: /*i18n*/ { id: 'Which steel?' },
  working: /*i18n*/ { id: 'Working out' },
  sizesCode: /*i18n*/ {
    id: 'Start sizes: {code}, which names no wind speed. Your engineer checks it and signs before you build.',
  },
  sizesCodeWind: /*i18n*/ {
    id: 'Start sizes: {code}, which names no wind speed. {wind} Your engineer checks it and signs before you build.',
  },
  sizesCodeShort: /*i18n*/ {
    id: 'Sizes: {code}, which names no wind speed. Your engineer checks.',
  },
  sizesCodeWindShort: /*i18n*/ {
    id: 'Sizes: {code}, which names no wind speed. {wind} Your engineer checks.',
  },
  /** The district has more than one speed: its sentence already names the engineer. */
  sizesCodeWindsShort: /*i18n*/ { id: 'Sizes: {code}, which names no wind speed. {wind}' },
  sizesOwn: /*i18n*/ {
    id: "Start sizes: Raylinea's own, not a code. Your engineer checks it and signs before you build.",
  },
  sizesOwnShort: /*i18n*/ { id: "Sizes: Raylinea's own, not a code. Your engineer checks." },
  use: /*i18n*/ { id: 'Use this steel' },
  pick: /*i18n*/ { id: 'Use {frame}: {kg}, {legs}' },
  pickKg: /*i18n*/ { id: 'Use {frame}: {kg}' },
} as const;

const BAR = {
  andMore: /*i18n*/ { id: '{name} and {count, plural, one {# more} other {# more}}' },
  /** A frame whose legs a hand made another kind: "Slotted strut legs, RHS rafters". */
  mixed: /*i18n*/ { id: '{legs} legs, {rafters} rafters' },
  bars: /*i18n*/ { id: '{count, plural, one {# bar of {bar}} other {# bars of {bar}}}' },
  choose: /*i18n*/ { id: 'Choose another steel: {name}' },
  sizes: /*i18n*/ { id: 'Sizes' },
  parts: /*i18n*/ { id: 'Parts' },
  plan: /*i18n*/ { id: 'Leg plan' },
  weather: /*i18n*/ { id: 'Weather' },
  more: /*i18n*/ { id: 'More' },
  tools: /*i18n*/ { id: 'Steel tools' },
  done: /*i18n*/ { id: 'Done' },
} as const;

const SAID = {
  making: /*i18n*/ { id: 'Making the steel…' },
  failed: /*i18n*/ { id: 'Could not make the steel' },
  failedWhy: /*i18n*/ { id: 'Your panels are as you left them.' },
  failedKept: /*i18n*/ { id: 'Your steel stays as it was saved.' },
  /** The card's new steel failed over steel the design has: that steel stays. */
  failedOver: /*i18n*/ { id: 'The steel you have now stays.' },
  change: /*i18n*/ { id: 'Change the steel' },
  retry: /*i18n*/ { id: 'Try again' },
  without: /*i18n*/ { id: 'Go on without' },
  none: /*i18n*/ {
    id: '{count, plural, one {No steel under this panel yet} other {No steel under these # panels yet}}',
  },
  choose: /*i18n*/ { id: 'Choose steel' },
  noPanels: /*i18n*/ { id: 'Put panels first' },
  backTo: /*i18n*/ { id: 'Back to {step}' },
  /**
   * A reader who may only look, with no one holding the turn (`E09`); while someone does,
   * `editingNow` names them.
   */
  lookOnly: /*i18n*/ { id: 'You may look, not change' },
} as const;

/** The Structure step's words, one group of the studio canvas's (`studioCanvasWords`). */
export function studioSteelWords(t: T) {
  /** The line under the frames: where the start sizes come from, and the code's wind where it is known. */
  const sizes = (
    code: string | null,
    codeWind: CodeWindFigures | null,
    short: boolean,
  ): TranslatedText => {
    if (code === null) return t(short ? CARD.sizesOwnShort : CARD.sizesOwn);
    if (codeWind === null) return t(short ? CARD.sizesCodeShort : CARD.sizesCode, { code });
    const wind = codeWindSentence(t, codeWind);
    const phone = codeWind.low === undefined ? CARD.sizesCodeWindShort : CARD.sizesCodeWindsShort;
    return t(short ? phone : CARD.sizesCodeWind, { code, wind });
  };
  const legs = (count: number) => t(CARD.legs, { count });
  const roofs = studioSteelRoofsWords(t);
  /** A frame's name; a roof frame's on the roof it stands on, where its name follows the material. */
  const frame = (ready: CardFrame, on: RoofMaterial = 'rcc'): TranslatedText => {
    const own = (FRAME as Readonly<Record<string, { id: string }>>)[ready];
    return own === undefined ? (roofs.roofFrame(ready, on) ?? t(FRAME.channel)) : t(own);
  };
  return {
    ...studioSteelNotesWords(t),
    /** The sizes on the steel, a picked part and a row's number. */
    marks: studioSteelSizesWords(t),
    /** A leg changed by hand: its acts, a pull, its section, its row's height, legs placed and taken out. */
    hand: studioSteelLegsWords(t),
    /** Rows, joints and feet changed by hand, All steel, the floor's fall, a slab joint. */
    rows: studioSteelRowsWords(t),
    parts: studioSteelPartsWords(t),
    views: studioSteelViewsWords(t),
    /** The walkways: the paths offered, each one's choices, the line at the top. */
    walks: studioSteelWalksWords(t),
    /** What changed while away, the question before steel a hand changed goes, own frames, the engineer's list. */
    follow: studioSteelFollowWords(t),
    /** Every roof on the card: its frames, their words, its questions and their sheets. */
    roofs,
    /** The card while a part of it is not in, and over steel that stands. */
    card: studioSteelCardWords(t),
    /** What another step says of the steel: a panel over a walkway, a leg on a thing. */
    ask: studioSteelAskWords(t),
    /** Rails on a sheet or tile roof: the panels turned for rail-less, a rail's supports. */
    rails: studioSteelRailsWords(t),
    /** Taps on the 3D that mark a thing of a roof's floor. */
    taps: studioSteelTapsWords(t),
    frame,
    cardTitle: (panels: number) => t(CARD.title, { count: panels }),
    legs,
    /** A frame lying on its roof is counted by its rails: it has no legs. */
    railsCount: (count: number) => t(CARD.rails, { count }),
    /** A rail-less frame has neither: its brackets. */
    bracketsCount: (count: number) => t(CARD.brackets, { count }),
    /** On a seam roof, the clamps its panels are held by. */
    seamClampsCount: (count: number) => t(CARD.seamClamps, { count }),
    /** The tile that weighs least; in a market with a table of sizes, of those that meet it (`code`, "MNRE"). */
    lightest: (code: string | null) =>
      code === null ? t(CARD.lightest) : t(CARD.lightestMeets, { code }),
    which: t(CARD.which),
    working: t(CARD.working),
    sizes,
    use: t(CARD.use),
    /**
     * A tile as a screen reader says it: its name, then `kg` and what holds it ("64 legs", "17 rails"),
     * already in the reader's words; `holds` `null` where nothing is counted.
     */
    pickNamed: (name: TranslatedText | string, kg: string, holds: TranslatedText | null) =>
      holds === null
        ? t(CARD.pickKg, { frame: name, kg })
        : t(CARD.pick, { frame: name, kg, legs: holds }),
    /** "Slotted strut legs, RHS rafters": the legs' frame by name, the rafters by their section mark. */
    mixedName: (legs: TranslatedText, rafters: string): TranslatedText =>
      t(BAR.mixed, { legs, rafters }),
    /** "C section and 1 more": the name most rows have, and how many other frames there are. */
    barName: (name: TranslatedText, others: number): TranslatedText =>
      others === 0 ? name : t(BAR.andMore, { name, count: others }),
    /** "52 bars of 6 m": `bar` already says its unit. */
    bars: (count: number, bar: string) => t(BAR.bars, { count, bar }),
    chooseAgain: (name: TranslatedText) => t(BAR.choose, { name }),
    place: {
      sizes: t(BAR.sizes),
      parts: t(BAR.parts),
      plan: t(BAR.plan),
      weather: t(BAR.weather),
      more: t(BAR.more),
    },
    done: t(BAR.done),
    tools: t(BAR.tools),
    making: t(SAID.making),
    failed: t(SAID.failed),
    failedWhy: t(SAID.failedWhy),
    failedKept: t(SAID.failedKept),
    failedOver: t(SAID.failedOver),
    change: t(SAID.change),
    retry: t(SAID.retry),
    without: t(SAID.without),
    none: (panels: number) => t(SAID.none, { count: panels }),
    choose: t(SAID.choose),
    noPanels: t(SAID.noPanels),
    lookOnly: t(SAID.lookOnly),
    /** "Back to Panels": the step that sent the person here, by its name. */
    backTo: (step: TranslatedText) => t(SAID.backTo, { step }),
  };
}

export type StudioSteelWords = ReturnType<typeof studioSteelWords>;
