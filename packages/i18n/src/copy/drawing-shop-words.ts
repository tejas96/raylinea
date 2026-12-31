import type { CutsWords, HoleSaid, HolesWords, SteelBarKind } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';
import { steelPartWord } from './studio-steel-parts';

type T = Translator['t'];

/** What the workshop's sheets say: the cutting list, and the fabrication drawing. */

/** The zinc, for steel that is dipped after the workshop and for sheet that has its coat before it. */
const COAT = {
  hot_dip: /*i18n*/ { id: 'Cut and drill first. Then hot-dip galvanise (HDG).' },
  zam: /*i18n*/ {
    id: 'The steel has its zinc already. Paint each cut end and each hole with zinc paint.',
  },
} as const;

const CUTS = {
  bars: /*i18n*/ { id: '{count, plural, one {# bar} other {# bars}} of {length}' },
  section: /*i18n*/ { id: '{size}: {parts}' },
  times: /*i18n*/ { id: '× {count, number}' },
  whole: /*i18n*/ { id: 'Whole bars' },
  pieces: /*i18n*/ { id: 'Pieces' },
  mark: /*i18n*/ { id: 'Mark' },
  mm: /*i18n*/ { id: 'mm' },
  nos: /*i18n*/ { id: 'nos' },
  next: /*i18n*/ {
    id: '{count, plural, one {The last sheet lists} other {The last # sheets list}} each piece.',
  },
  inMm: /*i18n*/ { id: 'All lengths are in millimetres.' },
  saw: /*i18n*/ { id: 'The saw takes {mm} mm for each cut. It is not in the lengths.' },
  rest: /*i18n*/ { id: 'The last {mm} mm of each bar are not used.' },
  over: /*i18n*/ { id: 'Red: longer than a whole bar. Buy this piece at its own length.' },
  legs: /*i18n*/ {
    id: 'A leg is up to 10 mm longer than it stands. The slot at its top takes that up.',
  },
  letters: /*i18n*/ {
    id: '{one} and {other} have the same length. Only their holes are different.',
  },
  others: /*i18n*/ {
    id: 'Only bars are on this list. The BOM has the plates, bolts and other parts.',
  },
  beams: /*i18n*/ { id: 'The beams are not on this list: an engineer sizes them.' },
} as const;

const SIDE = {
  top: /*i18n*/ { id: 'Top' },
  web: /*i18n*/ { id: 'Web' },
  under: /*i18n*/ { id: 'Under' },
  face: /*i18n*/ { id: 'Flat' },
} as const;

const HOLES = {
  long: /*i18n*/ { id: '{mm} mm' },
  many: /*i18n*/ { id: '{size}, {count, number} nos' },
  tooNear: /*i18n*/ { id: 'Holes too near' },
  title: /*i18n*/ { id: 'Holes' },
  slot: /*i18n*/ { id: 'Slot {size}' },
  round: /*i18n*/ { id: 'Round {size}' },
  bolt: /*i18n*/ { id: 'Round {size}, for {bolt}' },
  drain: /*i18n*/ { id: 'Round {size}, for water' },
  vent: /*i18n*/ { id: 'Round {size}, for the zinc' },
  through: /*i18n*/ { id: '{hole}, both walls' },
  count: /*i18n*/ { id: 'Count' },
  marks: /*i18n*/ { id: 'Marks on this sheet' },
  pieces: /*i18n*/ { id: 'Pieces' },
  holes: /*i18n*/ { id: 'Holes' },
} as const;

const NOTES = {
  left: /*i18n*/ {
    id: 'Not to scale. Each number is in millimetres, from the left end to the middle of the hole.',
  },
  foot: /*i18n*/ { id: 'The left end of a leg is its foot.' },
  middle: /*i18n*/ {
    id: 'You see the back of the web, with the top side up. Each hole is on the middle line of its side.',
  },
  off: /*i18n*/ {
    id: 'You see the back of the web, with the top side up. A hole is on the middle line of its side. “+6” on the web is 6 mm over it. “+6” on another side is 6 mm nearer to the web.',
  },
  punch: /*i18n*/ { id: 'Punch the slots, drill the other holes. Do not burn a hole.' },
  plates: /*i18n*/ { id: 'Plates, cleats and their holes: drawing S-03.' },
  near: /*i18n*/ {
    id: 'The holes of {names} are too near each other or an end. Ask the designer before you drill.',
  },
  bare: /*i18n*/ { id: 'Only cut, no holes: {names}.' },
  rails: /*i18n*/ { id: 'Only cut, no holes: {names}. A rail holds its parts in its slot.' },
  byMaker: /*i18n*/ { id: 'Drill {names} as the maker of the frame says.' },
  byEngineer: /*i18n*/ {
    id: 'An engineer draws a joint of {names}. Its holes are not here: ask for them before the zinc.',
  },
  run: /*i18n*/ { id: '{first} to {last}' },
  of: /*i18n*/ { id: '{names}: {says}' },
} as const;

/** A part where a section is cut into it, by its name for many. */
const partsWord = (t: T, parts: readonly SteelBarKind[]): string =>
  parts.map((part) => steelPartWord(t, part, 'other') ?? part).join(', ');

export function drawingCutsWords(t: T, { unit }: DrawingFigures): CutsWords {
  return {
    bars: (count, metres) =>
      t(CUTS.bars, { count, length: unit(metres, 'm', { maximumFractionDigits: 2 }) }),
    section: (size, parts) => t(CUTS.section, { size, parts: partsWord(t, parts) }),
    times: (count) => t(CUTS.times, { count }),
    whole: t(CUTS.whole),
    pieces: {
      title: t(CUTS.pieces),
      heads: { mark: t(CUTS.mark), mm: t(CUTS.mm), nos: t(CUTS.nos) },
      next: (count) => t(CUTS.next, { count }),
    },
    notes: {
      ...{ mm: t(CUTS.inMm), saw: (mm) => t(CUTS.saw, { mm }), rest: (mm) => t(CUTS.rest, { mm }) },
      ...{ over: t(CUTS.over), legs: t(CUTS.legs) },
      letters: (one, other) => t(CUTS.letters, { one, other }),
      ...{ others: t(CUTS.others), beams: t(CUTS.beams) },
    },
  };
}

/** A hole by its size, and what it is for. */
function holeSaid(t: T, { for: use, mm, longMm, bolt, through }: HoleSaid): string {
  const size = longMm === null ? `${mm}` : `${mm} × ${longMm}`;
  const hole = () => {
    if (use !== 'bolt') return t(HOLES[use], { size });
    if (longMm !== null) return t(HOLES.slot, { size });
    return bolt === null ? t(HOLES.round, { size }) : t(HOLES.bolt, { size, bolt: `M${bolt}` });
  };
  return through ? t(HOLES.through, { hole: hole() }) : hole();
}

export function drawingHolesWords(t: T): HolesWords {
  return {
    long: (mm) => t(HOLES.long, { mm }),
    many: (size, count) => t(HOLES.many, { size, count }),
    side: { top: t(SIDE.top), web: t(SIDE.web), under: t(SIDE.under), face: t(SIDE.face) },
    tooNear: t(HOLES.tooNear),
    legend: { title: t(HOLES.title), hole: (hole) => holeSaid(t, hole) },
    count: {
      ...{ title: t(HOLES.count), marks: t(HOLES.marks) },
      ...{ pieces: t(HOLES.pieces), holes: t(HOLES.holes) },
    },
    notes: {
      ...{ left: t(NOTES.left), foot: t(NOTES.foot), middle: t(NOTES.middle) },
      ...{ off: t(NOTES.off), punch: t(NOTES.punch), plates: t(NOTES.plates) },
      near: (names) => t(NOTES.near, { names }),
      bare: (names) => t(NOTES.bare, { names }),
      rails: (names) => t(NOTES.rails, { names }),
      byMaker: (names) => t(NOTES.byMaker, { names }),
      byEngineer: (names) => t(NOTES.byEngineer, { names }),
      run: (first, last) => t(NOTES.run, { first, last }),
      of: (names, says) => t(NOTES.of, { names, says }),
      coat: { hot_dip: t(COAT.hot_dip), zam: t(COAT.zam) },
    },
  };
}
