import type { TranslatedText } from '@raylinea/contracts';
import type { LegOutRefused, LegShape, PartScope, SizedPart } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * A leg changed by hand: the picked leg's acts, a pull, its section, its row's height,
 * legs placed and taken out. A section's letter (C, U, Z), mm, kg and a maker's table are never
 * translated; never a word that says strong, safe, enough or passed.
 */
const ACT = {
  copy: /*i18n*/ { id: 'Copy' },
  shape: /*i18n*/ { id: 'Shape' },
  height: /*i18n*/ { id: 'Height' },
  foot: /*i18n*/ { id: 'Foot' },
  out: /*i18n*/ { id: 'Delete' },
  acts: /*i18n*/ { id: 'What to do with this leg' },
} as const;

const PULL = {
  apart: /*i18n*/ { id: '{before} and {after} between legs' },
  between: /*i18n*/ { id: '{length} between legs' },
  setMost: /*i18n*/ { id: 'you set {most} at most' },
  sagRod: /*i18n*/ { id: 'past {most} the rule asks for a sag rod' },
  slide: /*i18n*/ { id: 'Foot {length} along its rafter' },
} as const;

/** The eight leg shapes by name; a section's letter stays as the trade writes it. */
const SHAPE: Readonly<Record<LegShape, { id: string }>> = {
  c: /*i18n*/ { id: 'C' },
  strut: /*i18n*/ { id: 'Strut' },
  square: /*i18n*/ { id: 'Square' },
  box: /*i18n*/ { id: 'Box' },
  pipe: /*i18n*/ { id: 'Pipe' },
  angle: /*i18n*/ { id: 'Angle' },
  u: /*i18n*/ { id: 'U' },
  z: /*i18n*/ { id: 'Z' },
};

const SHEET = {
  legs: /*i18n*/ { id: 'Legs' },
  own: /*i18n*/ { id: 'Your own size' },
  kgSource: /*i18n*/ { id: '{kg} a metre. Makers’ tables: {source}.' },
  kgOwn: /*i18n*/ { id: '{kg} a metre, as you typed it.' },
  more: /*i18n*/ { id: '+{kg} of steel' },
  less: /*i18n*/ { id: '−{kg} of steel' },
  high: /*i18n*/ { id: 'Height, mm' },
  wide: /*i18n*/ { id: 'Width, mm' },
  across: /*i18n*/ { id: 'Outside size, mm' },
  lip: /*i18n*/ { id: 'Lip, mm' },
  thick: /*i18n*/ { id: 'Thickness, mm' },
  kgM: /*i18n*/ { id: 'Weight a metre, kg' },
  useOwn: /*i18n*/ { id: 'Use this size' },
  ownWrong: /*i18n*/ { id: 'Type each number from its maker’s table' },
  sizes: /*i18n*/ { id: 'Sizes of {shape}' },
} as const;

const SCOPE = {
  part: /*i18n*/ { id: 'This leg' },
  row: /*i18n*/ { id: 'This row' },
  all: /*i18n*/ { id: '{count, plural, one {All # row} other {All # rows}}' },
  keeps: /*i18n*/ {
    id: '{count, plural, one {# row keeps yours} other {# rows keep yours}}',
  },
  scope: /*i18n*/ { id: 'What it changes' },
} as const;

/** The section sheet's title for each part it sizes. */
const PART_TITLE: Readonly<Record<SizedPart, { id: string }>> = {
  leg: SHEET.legs,
  rafter: /*i18n*/ { id: 'Rafters' },
  purlin: /*i18n*/ { id: 'Purlins' },
  brace: /*i18n*/ { id: 'Braces' },
  beam: /*i18n*/ { id: 'Beams' },
};

/** *This part* on the switch; a purlin runs the whole row, so it has none. */
const PART_HERE: Readonly<Record<Exclude<SizedPart, 'purlin'>, { id: string }>> = {
  leg: SCOPE.part,
  rafter: /*i18n*/ { id: 'This rafter' },
  brace: /*i18n*/ { id: 'This brace' },
  beam: /*i18n*/ { id: 'This beam' },
};

const HEIGHT = {
  title: /*i18n*/ { id: 'Height of row {number}' },
  low: /*i18n*/ { id: 'Low edge over the floor' },
  least: /*i18n*/ { id: 'Least {length}' },
  walkUnder: /*i18n*/ { id: 'Walk under {length}' },
  legs: /*i18n*/ { id: 'Front legs, back legs' },
  legsAre: /*i18n*/ { id: '{front}, {back}' },
  sun: /*i18n*/ { id: 'Sun on the row behind' },
  same: /*i18n*/ { id: 'No change' },
  shades: /*i18n*/ {
    id: '{count, plural, one {# row in shade at midwinter} other {# rows in shade at midwinter}}',
  },
  under: /*i18n*/ {
    id: 'Under {least}: the rule asks at least {least}. Your engineer sees this row in a list.',
  },
  figure: /*i18n*/ { id: 'The row from its side: low edge {low}, tilt {tilt}°' },
} as const;

const PLACE = {
  copy: /*i18n*/ { id: 'Tap where the copy goes' },
  add: /*i18n*/ { id: 'Tap the row where the legs go' },
  addLeg: /*i18n*/ { id: 'Add a leg' },
  addLegShort: /*i18n*/ { id: 'Add leg' },
  addWhat: /*i18n*/ { id: 'then tap a row' },
} as const;

const OUT = {
  title: /*i18n*/ { id: '{length} between two legs' },
  sagRod: /*i18n*/ {
    id: 'Past {most} the rule asks for a sag rod. Your engineer sees this row in a list.',
  },
  span: /*i18n*/ { id: 'You set {most} at most. Your engineer sees this row in a list.' },
  leave: /*i18n*/ { id: 'Leave it so' },
  back: /*i18n*/ { id: 'Put the legs back' },
  stays: /*i18n*/ { id: 'This leg stays' },
} as const;

const STAYS: Readonly<Record<LegOutRefused, { id: string }>> = {
  end: /*i18n*/ {
    id: 'It stands under the ends of the bars: without it they would hang a whole bay.',
  },
  too_long: /*i18n*/ { id: 'The bay left would be longer than any frame spans.' },
};

/** The words of a leg changed by hand, one group of the Structure step's (`studioSteelWords`). */
export function studioSteelLegsWords(t: T) {
  return {
    act: {
      copy: t(ACT.copy),
      shape: t(ACT.shape),
      height: t(ACT.height),
      foot: t(ACT.foot),
      out: t(ACT.out),
    },
    acts: t(ACT.acts),
    /** "1.53 m and 2.57 m between legs": lengths already in their unit. */
    apart: (before: string, after: string) => t(PULL.apart, { before, after }),
    between: (length: string) => t(PULL.between, { length }),
    setMost: (most: string) => t(PULL.setMost, { most }),
    sagRod: (most: string) => t(PULL.sagRod, { most }),
    slide: (length: string) => t(PULL.slide, { length }),
    shapeName: (shape: LegShape) => t(SHAPE[shape]),
    legs: t(SHEET.legs),
    /** The section sheet's title: "Legs", "Purlins", "Beams". */
    partTitle: (part: SizedPart) => t(PART_TITLE[part]),
    own: t(SHEET.own),
    /** "3.74 kg a metre. Makers' tables: APL Apollo, Tata Structura." `kg` already in its unit. */
    kgSource: (kg: string, source: string | null) =>
      source === null ? t(SHEET.kgOwn, { kg }) : t(SHEET.kgSource, { kg, source }),
    /** "+49 kg of steel": `kg` already in its unit, without its sign. */
    kgMore: (kg: string, more: boolean) => t(more ? SHEET.more : SHEET.less, { kg }),
    ownField: {
      h: t(SHEET.high),
      b: t(SHEET.wide),
      across: t(SHEET.across),
      lip: t(SHEET.lip),
      t: t(SHEET.thick),
      kgM: t(SHEET.kgM),
    },
    useOwn: t(SHEET.useOwn),
    ownWrong: t(SHEET.ownWrong),
    sizesOf: (shape: LegShape) => t(SHEET.sizes, { shape: t(SHAPE[shape]) }),
    /** The switch's word for a scope; *This part* names the part: "This leg", "This rafter". */
    scope: (scope: PartScope, count: number, part: SizedPart = 'leg'): TranslatedText => {
      if (scope === 'all') return t(SCOPE.all, { count });
      return t(scope === 'part' && part !== 'purlin' ? PART_HERE[part] : SCOPE.row);
    },
    /** Under *All 11 rows*: "1 row keeps yours", the rows with a change of their own it leaves. */
    keeps: (count: number) => t(SCOPE.keeps, { count }),
    scopeName: t(SCOPE.scope),
    height: {
      title: (number: number) => t(HEIGHT.title, { number }),
      low: t(HEIGHT.low),
      /** "Least 0.60 m": the rule's least low edge, already in its unit. */
      least: (length: string) => t(HEIGHT.least, { length }),
      walkUnder: (length: string) => t(HEIGHT.walkUnder, { length }),
      legs: t(HEIGHT.legs),
      legsAre: (front: string, back: string) => t(HEIGHT.legsAre, { front, back }),
      sun: t(HEIGHT.sun),
      same: t(HEIGHT.same),
      shades: (count: number) => t(HEIGHT.shades, { count }),
      under: (least: string) => t(HEIGHT.under, { least }),
      figure: (low: string, tilt: string) => t(HEIGHT.figure, { low, tilt }),
    },
    place: {
      copy: t(PLACE.copy),
      add: t(PLACE.add),
      addLeg: t(PLACE.addLeg),
      addLegShort: t(PLACE.addLegShort),
      addWhat: t(PLACE.addWhat),
    },
    out: {
      title: (length: string) => t(OUT.title, { length }),
      sagRod: (most: string) => t(OUT.sagRod, { most }),
      span: (most: string) => t(OUT.span, { most }),
      leave: t(OUT.leave),
      back: t(OUT.back),
      stays: t(OUT.stays),
      why: (why: LegOutRefused) => t(STAYS[why]),
    },
  };
}
