import type {
  LegEnd,
  SteelBuildTight,
  SteelPartName,
  StepSaid,
  StepsHead,
  StepsWords,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';
import { eachWord, type Words } from './each-word';
import { inSentence, steelPartWord } from './studio-steel-parts';
import { studioSteelViewsWords } from './studio-steel-views';

type T = Translator['t'];

/** What the assembly steps say: what a person does is said as the app says it. */

const TITLE = {
  title: /*i18n*/ { id: 'How to build one table' },
  under: /*i18n*/ { id: 'Example: table {tables}. Orange: the new part of each step' },
  earth: /*i18n*/ { id: 'Earthing' },
  check: /*i18n*/ { id: 'Check' },
} as const;

const OWN: Words<StepSaid> = {
  places: /*i18n*/ { id: 'Mark each place from drawing S-02.' },
  weights: /*i18n*/ { id: 'The BOM has how many weights, and how heavy.' },
  noWeights: /*i18n*/ {
    id: 'Nobody has set the weights yet. The paper of the frame’s maker has them.',
  },
  welded: /*i18n*/ { id: 'Each leg comes with its base plate welded on.' },
  join: /*i18n*/ { id: 'Join the pieces of a long bar first: drawing S-03.' },
  persons: /*i18n*/ { id: '2 persons for each panel' },
  frames: /*i18n*/ { id: 'Join the frame of each panel to the next one.' },
  pit: /*i18n*/ { id: 'Take the green cable to its pit: drawing E-05.' },
  paint: /*i18n*/ { id: 'Paint each end cut on the site with zinc paint.' },
  diagonals: /*i18n*/ { id: 'The two diagonals of the table are the same.' },
  mark: /*i18n*/ { id: 'Put a paint mark on each bolt that is tight.' },
  photo: /*i18n*/ { id: 'Take one photo of the table.' },
};

const END: Words<LegEnd> = {
  front: /*i18n*/ { id: 'Front: {pieces}' },
  middle: /*i18n*/ { id: 'Middle: {pieces}' },
  back: /*i18n*/ { id: 'Back: {pieces}' },
  top: /*i18n*/ { id: 'Top: {pieces}' },
};

const SAYS = {
  piece: /*i18n*/ { id: '{count} × {mark}, {mm} mm' },
  pieces: /*i18n*/ { id: '{count} × {mark}' },
  part: /*i18n*/ { id: '{count} {part}' },
  partSized: /*i18n*/ { id: '{count} {part}, {size}' },
  metres: /*i18n*/ { id: '{part}: {metres}' },
  bolts: /*i18n*/ { id: '{count, plural, one {# bolt {name}} other {# bolts {name}}}, {nm}' },
  nuts: /*i18n*/ { id: '{count, plural, one {# nut M{d}} other {# nuts M{d}}}, {nm}' },
  anchors: /*i18n*/ { id: '{count, plural, one {# anchor {name}} other {# anchors {name}}}, {nm}' },
  nm: /*i18n*/ { id: '{nm} Nm' },
  byMaker: /*i18n*/ { id: 'turn as its maker says' },
  panels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  tied: /*i18n*/ {
    id: '{count, plural, one {Under each block, glue # bar of {mm} mm into the slab first, {deep} mm deep.} other {Under each block, glue # bars of {mm} mm into the slab first, {deep} mm deep.}}',
  },
  cast: /*i18n*/ {
    id: '{count, plural, one {Stand # leg over its J-bolts. Bring its top to its height, the nuts finger tight now.} other {Stand # legs over their J-bolts. Bring all tops in line, the nuts finger tight now.}}',
  },
  gap: /*i18n*/ { id: '{mm} mm between two panels.' },
  edges: /*i18n*/ { id: 'Low edge {low}, high edge {high}' },
  tilt: /*i18n*/ { id: 'Tilt {degrees}' },
} as const;

const EACH = { title: /*i18n*/ { id: 'Each table' } } as const;
const HEADS: Words<StepsHead> = {
  table: /*i18n*/ { id: 'Table' },
  legs: /*i18n*/ { id: 'Legs' },
  rafters: /*i18n*/ { id: 'Raft.' },
  purlins: /*i18n*/ { id: 'Purl.' },
  rails: /*i18n*/ { id: 'Rails' },
  feet: /*i18n*/ { id: 'Feet' },
  braces: /*i18n*/ { id: 'Brac.' },
  mid: /*i18n*/ { id: 'Mid' },
  end: /*i18n*/ { id: 'End' },
};

const BARS = {
  title: /*i18n*/ { id: 'Bars of one table: table {tables}' },
  leg: /*i18n*/ { id: '{leg}, {end}' },
} as const;
const BAR_HEADS: Words<'mark' | 'part' | 'mm' | 'nos'> = {
  mark: /*i18n*/ { id: 'Mark' },
  part: /*i18n*/ { id: 'Part' },
  mm: /*i18n*/ { id: 'mm' },
  nos: /*i18n*/ { id: 'Nos' },
};
const LEG_AT: Words<LegEnd> = {
  front: /*i18n*/ { id: 'front' },
  middle: /*i18n*/ { id: 'middle' },
  back: /*i18n*/ { id: 'back' },
  top: /*i18n*/ { id: 'top' },
};

const BOLTS = {
  title: /*i18n*/ { id: 'Bolts' },
  at: /*i18n*/ { id: '{bolt}, {joint}' },
  maker: /*i18n*/ { id: 'Maker' },
} as const;
const HOLDS: Words<SteelBuildTight> = {
  leg_rafter: /*i18n*/ { id: 'leg and rafter' },
  cleat_leg: /*i18n*/ { id: 'plate and leg' },
  cleat_rafter: /*i18n*/ { id: 'plate and rafter' },
  rafter_purlin: /*i18n*/ { id: 'purlin' },
  brace: /*i18n*/ { id: 'brace' },
  clamp: /*i18n*/ { id: 'clamp' },
  panel_bolt: /*i18n*/ { id: 'panel' },
  bar_join: /*i18n*/ { id: 'splice piece' },
  rail_cross: /*i18n*/ { id: 'rail on rail' },
  rail_join: /*i18n*/ { id: 'rail joint' },
  anchor: /*i18n*/ { id: 'J-bolt nut' },
  slab_anchor: /*i18n*/ { id: 'anchor' },
};

const BRING = {
  title: /*i18n*/ { id: 'Bring' },
  wrench: /*i18n*/ { id: 'Torque wrench, with sockets for {sizes}' },
  drill: /*i18n*/ { id: 'Hammer drill, and a pump to clean each hole' },
  level: /*i18n*/ { id: 'Spirit level, tape, chalk line' },
  paint: /*i18n*/ { id: 'Zinc paint, paint marker' },
  marker: /*i18n*/ { id: 'Paint marker' },
} as const;

const NOTES = {
  same: /*i18n*/ { id: 'Build table {tables} the same way.' },
  others: /*i18n*/ {
    id: 'Table {tables}: the steps are the same, but the bars are different. The next sheet has them.',
  },
  apart: /*i18n*/ {
    id: 'Table {tables}: built in other steps. The next sheet has the bars. The app shows the steps: Structure, How it is built.',
  },
  end: /*i18n*/ { id: 'The pictures show the right end of the table.' },
  kit: /*i18n*/ { id: 'This frame comes as a kit. Read the paper of its maker too.' },
  small: /*i18n*/ {
    id: 'The BOM has the small parts that no step names.',
  },
  byEngineer: /*i18n*/ { id: 'Table {tables}: an engineer draws the steel. It is not here.' },
  helmet: /*i18n*/ { id: 'Work with a helmet and a harness, and never alone.' },
  wind: /*i18n*/ { id: 'Stop when the wind is strong.' },
  power: /*i18n*/ {
    id: 'Panels make power as soon as the sun is up. Only an electrician joins their cables.',
  },
} as const;

export function drawingStepsWords(
  t: T,
  { number, unit, lengthUnit, degrees }: DrawingFigures,
): StepsWords {
  const app = studioSteelViewsWords(t).build;
  const turned = (nm: number | null) =>
    nm === null ? t(SAYS.byMaker) : t(SAYS.nm, { nm: number(nm) });
  const partOf = (part: SteelPartName, count: number) =>
    inSentence(steelPartWord(t, part, count === 1 ? 'one' : 'other') ?? part);
  return {
    title: t(TITLE.title),
    under: (tables) => t(TITLE.under, { tables }),
    step: (step, does) =>
      step === 'earth' || step === 'check' ? t(TITLE[step]) : app.titled(step, does),
    says: {
      ...eachWord(t, OWN),
      piece: (count, mark, mm) => t(SAYS.piece, { count: number(count), mark, mm: number(mm) }),
      pieces: (count, mark) => t(SAYS.pieces, { count: number(count), mark }),
      at: (end, pieces) => t(END[end], { pieces }),
      part: (part, count, size) => {
        const said = { count: number(count), part: partOf(part, count) };
        return size === null ? t(SAYS.part, said) : t(SAYS.partSized, { ...said, size });
      },
      metres: (part, metres) =>
        t(SAYS.metres, {
          part: steelPartWord(t, part, 'other') ?? part,
          metres: unit(metres, 'm', { maximumFractionDigits: 1 }),
        }),
      bolts: (count, name, nm) => t(SAYS.bolts, { count, name, nm: turned(nm) }),
      nuts: (count, d, nm) => t(SAYS.nuts, { count, d, nm: turned(nm) }),
      anchors: (count, name, nm) => t(SAYS.anchors, { count, name, nm: turned(nm) }),
      panels: (count) => t(SAYS.panels, { count }),
      gap: (mm) => t(SAYS.gap, { mm }),
      cure: app.cure,
      does: app.does,
      tied: (count, mm, deep) => t(SAYS.tied, { count, mm, deep }),
      legs: (cast, count) => (cast ? t(SAYS.cast, { count }) : app.legs(false, count)),
      sides: app.purlins,
      edges: (low, high) => t(SAYS.edges, { low: lengthUnit(low), high: lengthUnit(high) }),
      tilt: (tilt) => t(SAYS.tilt, { degrees: degrees(tilt) }),
    },
    each: { title: t(EACH.title), heads: eachWord(t, HEADS) },
    bars: {
      ...eachWord(t, BAR_HEADS),
      title: (tables) => t(BARS.title, { tables }),
      of: (part, end) => {
        const said = steelPartWord(t, part, 'one') ?? part;
        return end === null ? said : t(BARS.leg, { leg: said, end: t(LEG_AT[end]) });
      },
    },
    bolts: {
      title: t(BOLTS.title),
      at: (bolt, joint) => t(BOLTS.at, { bolt, joint: t(HOLDS[joint]) }),
      nm: (nm) => (nm === null ? t(BOLTS.maker) : t(SAYS.nm, { nm: number(nm) })),
    },
    bring: {
      title: t(BRING.title),
      wrench: (sizes) => t(BRING.wrench, { sizes }),
      ...{ drill: t(BRING.drill), level: t(BRING.level) },
      ...{ paint: t(BRING.paint), marker: t(BRING.marker) },
    },
    notes: {
      same: (tables) => t(NOTES.same, { tables }),
      others: (tables) => t(NOTES.others, { tables }),
      apart: (tables) => t(NOTES.apart, { tables }),
      ...{ end: t(NOTES.end), kit: t(NOTES.kit), small: t(NOTES.small) },
      byEngineer: (tables) => t(NOTES.byEngineer, { tables }),
      ...{ helmet: t(NOTES.helmet), wind: t(NOTES.wind), power: t(NOTES.power) },
    },
  };
}
