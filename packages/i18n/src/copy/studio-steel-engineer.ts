import type { TranslatedText } from '@raylinea/contracts';
import type { EngineerNote, EngineerStart, SteelCardNote } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { STRUCTURE_DISCLAIMER } from './structure-disclaimer';
import { studioSteelCheckedWords } from './studio-steel-checked';
import { studioSteelEngineerPlaceWords } from './studio-steel-engineer-place';
import { studioSteelEngineerWalksWords } from './studio-steel-engineer-walks';
import { ROWS_NAMED_MOST, rowNumbersOf } from './studio-steel-rows-named';

type T = Translator['t'];

/**
 * The list an engineer checks: each line a fact and, under it, where it comes
 * from. A figure comes in the reader's format with its unit; a code's name, a maker's and a section's
 * are shown as written. Nothing says safe, strong, enough or passed.
 */
const LIST = {
  more: /*i18n*/ { id: 'For the engineer' },
  moreWhat: /*i18n*/ { id: 'the list to check and sign' },
  title: /*i18n*/ { id: 'For the engineer' },
  said: /*i18n*/ { id: 'Each fact, and where it comes from' },
  frames: /*i18n*/ { id: 'The frames' },
  starts: /*i18n*/ { id: 'Start values' },
  notes: /*i18n*/ { id: 'Notes' },
  place: /*i18n*/ { id: 'The place' },
  weight: /*i18n*/ { id: 'Weight on the roof' },
  frame: /*i18n*/ { id: '{count, plural, one {{name}, on # row} other {{name}, on # rows}}' },
  frameFrom: /*i18n*/ { id: 'Sizes from {source}' },
  frameOwn: /*i18n*/ { id: 'Raylinea’s own start sizes, not a code' },
  company: /*i18n*/ { id: 'Your company’s frame' },
  limits: /*i18n*/ { id: 'Up to: {limits}' },
  limitsNone: /*i18n*/ { id: 'Its source names no limits' },
  limit: /*i18n*/ { id: '{name} {value}' },
  startsCount: /*i18n*/ {
    id: '{count, plural, one {# start value nobody changed} other {# start values nobody changed}}',
  },
  startsFrom: /*i18n*/ { id: 'Raylinea’s own and the market’s start values: check each' },
  torque: /*i18n*/ { id: '{nm} Nm' },
  noneUnknown: /*i18n*/ { id: 'Not known' },
  factFrom: /*i18n*/ { id: '{source}, read {day}' },
  disclaimer: STRUCTURE_DISCLAIMER,
} as const;

const START: Readonly<Record<EngineerStart, { id: string }>> = {
  sizes: /*i18n*/ { id: 'sizes' },
  spacing: /*i18n*/ { id: 'spacing' },
  clamp: /*i18n*/ { id: 'clamp place' },
  blocks: /*i18n*/ { id: 'blocks' },
  bolts: /*i18n*/ { id: 'bolts' },
  braces: /*i18n*/ { id: 'braces' },
  zinc: /*i18n*/ { id: 'zinc' },
  level: /*i18n*/ { id: 'level floor' },
  coat: /*i18n*/ { id: 'bare concrete' },
};

const NOTE = {
  lowEdge: /*i18n*/ {
    id: '{count, plural, one {# row has its low edge under {least}} other {# rows have their low edge under {least}}}',
  },
  lowEdgeNamed: /*i18n*/ {
    id: '{count, plural, one {Row {rows} has its low edge under {least}} other {Rows {rows} have their low edge under {least}}}',
  },
  lowEdgeFrom: /*i18n*/ { id: 'The market’s least low edge' },
  walkUnder: /*i18n*/ {
    id: '{count, plural, one {People walk under # row} other {People walk under # rows}}',
  },
  walkUnderFree: /*i18n*/ { id: 'Free height asked under the beams: {free}' },
  walkUnderOwn: /*i18n*/ { id: 'The free height under the beams is the engineer’s' },
  railless: /*i18n*/ { id: 'Rail-less brackets on the sheet' },
  raillessFrom: /*i18n*/ { id: 'Sheet at least {sheet}, ribs up to {rib}: the bracket maker’s' },
  cable: /*i18n*/ { id: '{maker}: the cables’ pull' },
  cableBy: /*i18n*/ { id: 'Taken by: {anchor}' },
  cableUnknown: /*i18n*/ { id: 'What takes the pull: not known' },
  inRoof: /*i18n*/ { id: '{maker}: heat behind the panels' },
  inRoofFrom: /*i18n*/ { id: 'The maker’s test papers' },
  pergola: /*i18n*/ {
    id: 'An engineer sizes the pergola’s beams, and their joints: post to beam, beam to purlin, the knees across',
  },
  pergolaFrom: /*i18n*/ { id: 'No source sizes them' },
  raised: /*i18n*/ {
    id: 'The raised blocks stand loose on the slab, nothing set into it: only their weight holds the frame down',
  },
  raisedFrom: /*i18n*/ { id: 'An engineer checks it' },
  holes: /*i18n*/ { id: 'Bolts through the panel: use only the holes the panel maker allows' },
  holesFrom: /*i18n*/ { id: 'The panel maker’s manual' },
  cleats: /*i18n*/ {
    id: '{count, plural, one {Each leg meets its rafter through a cleat plate {plates}, with # bolt {bolt}. The leg’s height rests on the clamp of the bolts in its slots alone, each under a plate washer and tightened to the table’s value} other {Each leg meets its rafter through a cleat plate {plates}, with # bolts {bolt}. The leg’s height rests on the clamp of the bolts in its slots alone, each under a plate washer and tightened to the table’s value}}',
  },
  cleatsFrom: /*i18n*/ {
    id: 'Raylinea’s own joint: the plate, its holes and its bolts, to confirm',
  },
  rodOver: /*i18n*/ { id: 'LA {n}: {height}, {length} over the highest panel' },
  rodUnder: /*i18n*/ { id: 'LA {n}: {height}, {length} lower than the highest panel' },
  rodAlone: /*i18n*/ { id: 'LA {n}: {height}' },
  rodsFrom: /*i18n*/ { id: 'What it protects: your engineer says' },
  walks: /*i18n*/ {
    id: '{count, plural, one {# walkway: its load and anchors} other {# walkways: their loads and anchors}}',
  },
  walksFrom: /*i18n*/ { id: 'Drawn by the app, sized by the engineer' },
  caps: /*i18n*/ {
    id: 'A cap is cast on the column stub at {legs}: an engineer checks the stub’s bars',
  },
  capsLeg: /*i18n*/ { id: 'leg {leg} of row {row}' },
  capsSaid: /*i18n*/ { id: 'The stubs: {stub}, as you said' },
  capsStart: /*i18n*/ { id: 'The stubs’ size is not said: {stub} to start' },
  soil: /*i18n*/ { id: 'Wet soil on the roof garden: {depth} deep, about {kg} on a square metre' },
  soilSaid: /*i18n*/ { id: 'Its depth as you said, at {per} a square metre for each 10 cm' },
  soilStart: /*i18n*/ {
    id: 'Its depth is not said: {depth} to start, at {per} a square metre for each 10 cm',
  },
  coatOthers: /*i18n*/ { id: 'The waterproof coat round the blocks is made good by others' },
  coatOthersFrom: /*i18n*/ { id: 'What you said of the floor' },
  shield: /*i18n*/ {
    id: '{count, plural, one {No wind shield at the high edge of # row} other {No wind shield at the high edge of # rows}}',
  },
  shieldFrom: /*i18n*/ { id: 'The government rule asks for one' },
} as const;

/** What raised each of the card's notes, in plain words: what the design says, or does not say yet. */
const NOTE_FROM: Readonly<Record<SteelCardNote['kind'], { id: string }>> = {
  hold: /*i18n*/ { id: 'What the roof is made of, and how its rows are held' },
  slab_has: /*i18n*/ { id: 'What you said of the slab' },
  weights: /*i18n*/ {
    id: 'None is laid out until the maker’s table or the engineer gives it',
  },
  no_steel: /*i18n*/ { id: 'Rows with no frame chosen' },
  beams: /*i18n*/ { id: 'Tall rows on a slab with no beams marked' },
  tall: /*i18n*/ { id: 'The rows’ height in Panels' },
  slab: /*i18n*/ { id: 'Bolts in a slab whose thickness is not given' },
  blocks: /*i18n*/ { id: 'The blocks under the legs' },
  moved: /*i18n*/ { id: 'Things on the roof, from the Objects step' },
  stuck: /*i18n*/ { id: 'Things on the roof, from the Objects step' },
  not_made: /*i18n*/ { id: 'Rows of a kind this app makes no frame for yet' },
  floor_level: /*i18n*/ { id: 'No fall given for the floor' },
  coat: /*i18n*/ { id: 'Blocks on a floor whose coat is not given' },
  cyclones: /*i18n*/ { id: 'The weather of this place' },
  marked: /*i18n*/ { id: 'The checker, apart from the steel maker' },
  asked: /*i18n*/ { id: 'What the frame stands on until you say it' },
  engineer: /*i18n*/ { id: 'The steel maker: your engineer decides' },
  said: /*i18n*/ { id: 'The steel maker, from the rows and the roof' },
};

const WEIGHT = {
  foot: /*i18n*/ { id: 'Up to {kg} on one foot' },
  footFrom: /*i18n*/ {
    id: '{count, plural, one {# foot: panels and steel, no wind counted} other {# feet: panels and steel, no wind counted}}',
  },
  load: /*i18n*/ { id: 'Up to {kg} on a square metre' },
  loadFrom: /*i18n*/ { id: 'Panels and steel on the roof they cover, no wind counted' },
  panelKg: /*i18n*/ { id: 'A panel with no weight on its sheet is left out' },
  notMade: /*i18n*/ { id: 'The steel is not made yet, so its weight waits' },
  notMadeFrom: /*i18n*/ { id: 'The parts, once the steel is made' },
} as const;

type ExtraNote = Exclude<EngineerNote, SteelCardNote>;
type Said = Readonly<Record<string, string>>;

/** "A cap is cast on the column stub at leg 1 of row 1, leg 3 of row 5…", and the stubs' size. */
function capsSaid(t: T, note: Extract<ExtraNote, { kind: 'caps' }>, said: Said) {
  const legs = note.legs.map(({ row, leg }) => t(NOTE.capsLeg, { row, leg })).join(', ');
  const stub = said.stub ?? '';
  return [
    t(NOTE.caps, { legs: assembled(legs) }),
    t(note.said ? NOTE.capsSaid : NOTE.capsStart, { stub }),
  ];
}

/** The wet soil of a roof garden: its depth and kilos, and whether its depth was said. */
function soilSaid(t: T, note: Extract<ExtraNote, { kind: 'soil' }>, said: Said) {
  const figures = { depth: said.depth ?? '', kg: said.kg ?? '', per: said.per ?? '' };
  return [t(NOTE.soil, figures), t(note.said ? NOTE.soilSaid : NOTE.soilStart, figures)];
}

/** Rows with their low edge under the least: named where the checker named a few, else counted (#42). */
function lowEdgeSaid(t: T, note: Extract<ExtraNote, { kind: 'low_edge' }>, least: string) {
  const { named } = note;
  return named.length > 0 && named.length <= ROWS_NAMED_MOST
    ? t(NOTE.lowEdgeNamed, { count: named.length, rows: rowNumbersOf(t, named), least })
    : t(NOTE.lowEdge, { count: note.rows, least });
}

/** An extra note's title and its source; figures already in the reader's format, in `said`. */
function noteSaid(t: T, note: ExtraNote, said: Readonly<Record<string, string>>) {
  switch (note.kind) {
    case 'low_edge':
      return [lowEdgeSaid(t, note, said.least ?? ''), t(NOTE.lowEdgeFrom)];
    case 'walk_under':
      return [
        t(NOTE.walkUnder, { count: note.rows }),
        said.free === undefined ? t(NOTE.walkUnderOwn) : t(NOTE.walkUnderFree, { free: said.free }),
      ];
    case 'railless':
      return [
        t(NOTE.railless),
        t(NOTE.raillessFrom, { sheet: said.sheet ?? '', rib: said.rib ?? '' }),
      ];
    case 'cable':
      return [
        t(NOTE.cable, { maker: note.maker }),
        said.anchor === undefined ? t(NOTE.cableUnknown) : t(NOTE.cableBy, { anchor: said.anchor }),
      ];
    case 'in_roof':
      return [t(NOTE.inRoof, { maker: note.maker }), t(NOTE.inRoofFrom)];
    case 'pergola':
      return [t(NOTE.pergola), t(NOTE.pergolaFrom)];
    case 'raised':
      return [t(NOTE.raised), t(NOTE.raisedFrom)];
    case 'holes':
      return [t(NOTE.holes), t(NOTE.holesFrom)];
    case 'cleats':
      return [
        t(NOTE.cleats, { count: note.bolts, plates: said.plates ?? '', bolt: said.bolt ?? '' }),
        t(NOTE.cleatsFrom),
      ];
    case 'rods':
      return [assembled(said.rods ?? ''), t(NOTE.rodsFrom)];
    case 'walks':
      return [t(NOTE.walks, { count: note.count }), t(NOTE.walksFrom)];
    case 'caps':
      return capsSaid(t, note, said);
    case 'soil':
      return soilSaid(t, note, said);
    case 'coat_others':
      return [t(NOTE.coatOthers), t(NOTE.coatOthersFrom)];
    case 'shield':
      return [t(NOTE.shield, { count: note.rows }), t(NOTE.shieldFrom)];
  }
}

export function studioSteelEngineerWords(t: T) {
  return {
    more: t(LIST.more),
    moreWhat: t(LIST.moreWhat),
    title: t(LIST.title),
    said: t(LIST.said),
    group: {
      frames: t(LIST.frames),
      starts: t(LIST.starts),
      notes: t(LIST.notes),
      place: t(LIST.place),
      weight: t(LIST.weight),
    },
    frame: (name: TranslatedText | string, count: number) => t(LIST.frame, { name, count }),
    /** Where a frame's sizes come from; `null`: the app's own start, not a code. */
    frameFrom: (source: string | null) =>
      source === null ? t(LIST.frameOwn) : t(LIST.frameFrom, { source }),
    company: t(LIST.company),
    /** The limits its source names, each "legs apart 2.00 m"; none named, a line that says so. */
    limits: (named: readonly { readonly name: TranslatedText; readonly value: string }[]) =>
      named.length === 0
        ? t(LIST.limitsNone)
        : t(LIST.limits, {
            limits: assembled(named.map((one) => t(LIST.limit, one)).join(', ')),
          }),
    starts: (count: number) => t(LIST.startsCount, { count }),
    startsFrom: t(LIST.startsFrom),
    /** The start values by name, the torque among them in its own unit. */
    startsNamed: (starts: readonly EngineerStart[], torqueNm: number | null) =>
      assembled(
        [
          ...starts.map((start) => t(START[start])),
          ...(torqueNm === null ? [] : [t(LIST.torque, { nm: torqueNm })]),
        ].join(', '),
      ),
    /** An extra note's title and source, its figures in `said` by the note's own names. */
    note: (note: ExtraNote, said: Readonly<Record<string, string>> = {}) => noteSaid(t, note, said),
    /** A lightning rod of the list, its figures in the reader's units; `over`: `null` with no panel there. */
    rod: (
      n: number,
      height: string,
      over: { readonly length: string; readonly lower: boolean } | null,
    ) =>
      over === null
        ? t(NOTE.rodAlone, { n, height })
        : t(over.lower ? NOTE.rodUnder : NOTE.rodOver, { n, height, length: over.length }),
    /** What raised a card note, in plain words. */
    noteFrom: (kind: SteelCardNote['kind']) => t(NOTE_FROM[kind]),
    notKnown: t(LIST.noneUnknown),
    factFrom: (source: string, day: string) => t(LIST.factFrom, { source, day }),
    ...studioSteelEngineerPlaceWords(t),
    walks: studioSteelEngineerWalksWords(t),
    checked: studioSteelCheckedWords(t),
    foot: (kg: string) => t(WEIGHT.foot, { kg }),
    footFrom: (count: number) => t(WEIGHT.footFrom, { count }),
    load: (kg: string) => t(WEIGHT.load, { kg }),
    loadFrom: t(WEIGHT.loadFrom),
    panelKg: t(WEIGHT.panelKg),
    notMade: t(WEIGHT.notMade),
    notMadeFrom: t(WEIGHT.notMadeFrom),
    disclaimer: t(LIST.disclaimer),
  };
}
