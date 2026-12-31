import type {
  FootOn,
  JointBolt,
  JointsWords,
  SteelBarKind,
  SteelCoat,
  SteelPartName,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';
import { eachWord, type Words } from './each-word';
import { inSentence, steelPartWord } from './studio-steel-parts';

type T = Translator['t'];

/** What the connection details say: each joint of the steel, its plate, its holes and its bolts. */

const FOOT: Words<FootOn> = {
  block: /*i18n*/ { id: 'Base plate on its block' },
  column: /*i18n*/ { id: 'Base plate on a column' },
  slab: /*i18n*/ { id: 'Base plate on the slab' },
};
const CLAMP: Words<'mid' | 'end' | 'panel_bolt'> = {
  mid: /*i18n*/ { id: 'Mid clamp' },
  end: /*i18n*/ { id: 'End clamp' },
  panel_bolt: /*i18n*/ { id: 'Panel bolt, through its own hole' },
};
const VIEW: Words<keyof JointsWords['view']> = {
  plate: /*i18n*/ { id: 'Plate, from the top' },
  cleatPlate: /*i18n*/ { id: 'Cleat plate' },
  angle: /*i18n*/ { id: 'Cleat angle, laid flat' },
  splice: /*i18n*/ { id: 'From the back of the web' },
  sleeve: /*i18n*/ { id: 'From the side, the sleeve is inside' },
  panel: /*i18n*/ { id: 'Panel' },
  slab: /*i18n*/ { id: 'Slab' },
  roof: /*i18n*/ { id: 'Roof' },
};
const PIECE: Words<keyof JointsWords['plates']['name']> = {
  plate: /*i18n*/ { id: 'Base plate' },
  cleatPlate: /*i18n*/ { id: 'Cleat plate' },
  angle: /*i18n*/ { id: 'Cleat angle' },
  splice: /*i18n*/ { id: 'Splice piece' },
  sleeve: /*i18n*/ { id: 'Inner sleeve' },
};
const BOLTS: Words<JointBolt> = {
  j_bolt: /*i18n*/ {
    id: '{count, plural, one {# J-bolt {name}} other {# J-bolts {name}}}, {nm}',
  },
  anchor: /*i18n*/ {
    id: '{count, plural, one {# anchor {name}} other {# anchors {name}}}, {nm}',
  },
  bolt: /*i18n*/ {
    id: '{count, plural, one {# bolt {name}} other {# bolts {name}}}, {nm}',
  },
};
const WELD: Words<SteelCoat> = {
  hot_dip: /*i18n*/ { id: 'Weld the leg all round, then dip it in zinc' },
  zam: /*i18n*/ { id: 'Weld the leg all round, then paint the weld with zinc paint' },
};
const NOTES: Words<Exclude<keyof JointsWords['notes'], 'byEngineer'>> = {
  scale: /*i18n*/ { id: 'Not to scale. All lengths are in millimetres.' },
  fromTop: /*i18n*/ {
    id: 'Cleat plate: the numbers at its sides are from the top of the plate to the middle of the hole.',
  },
  maker: /*i18n*/ { id: 'Maker: turn the bolt as its maker says.' },
  paint: /*i18n*/ { id: 'Paint each end cut on the site with zinc paint.' },
  engineer: /*i18n*/ { id: 'An engineer confirms each joint before the steel is made.' },
  kit: /*i18n*/ {
    id: 'A frame that comes as a kit: its other joints are in the paper of its maker.',
  },
  rails: /*i18n*/ { id: 'Fix what holds a rail to the roof as its maker says.' },
};

const SAYS = {
  pair: /*i18n*/ { id: '{one} to {other}' },
  bar: /*i18n*/ { id: '{part} {size}' },
  many: /*i18n*/ { id: '{count, plural, one {# no.} other {# nos}}' },
  waits: /*i18n*/ { id: 'An engineer draws this joint: its legs lean.' },
  block: /*i18n*/ { id: 'Block {size}, {concrete} concrete' },
  plate: /*i18n*/ {
    id: '{count, plural, one {Plate {size}, # hole of {mm}} other {Plate {size}, # holes of {mm}}}',
  },
  cleatPlate: /*i18n*/ {
    id: '{count, plural, one {Cleat plate {size}, # hole of {mm}} other {Cleat plate {size}, # holes of {mm}}}',
  },
  angle: /*i18n*/ { id: 'Cleat angle {size}, {mm} long' },
  angleHoles: /*i18n*/ { id: '2 holes of {mm}, one in each leg' },
  splice: /*i18n*/ { id: 'Splice piece {size}, {mm} long' },
  sleeve: /*i18n*/ { id: 'Inner sleeve {size}, {mm} long' },
  boltsIn: /*i18n*/ {
    id: '{count, plural, one {{part}: # bolt {name}} other {{part}: # bolts {name}}}, {nm}',
  },
  nm: /*i18n*/ { id: '{nm} Nm' },
  byMaker: /*i18n*/ { id: 'turn it as its maker says' },
  washer: /*i18n*/ { id: 'Square washer {side} × {thick} under each nut' },
  slotWasher: /*i18n*/ { id: 'Square washer {side} × {thick} on each slot' },
  holes: /*i18n*/ { id: '{part}: round holes of {mm}' },
  slots: /*i18n*/ { id: '{part}: slots {wide} × {long}' },
  tied: /*i18n*/ {
    id: '{count, plural, one {# bar of {mm} mm, glued {deep} mm into the slab} other {# bars of {mm} mm, glued {deep} mm into the slab}}',
  },
  grout: /*i18n*/ { id: 'Grout under the plate' },
  soil: /*i18n*/ { id: 'The top of the block is {mm} mm over the soil' },
  crush: /*i18n*/ { id: 'Put a sleeve on the bolt inside the tube' },
  gap: /*i18n*/ { id: '{mm} mm between two panels' },
  out: /*i18n*/ { id: 'The bolt is {mm} mm outside the panel frame' },
  frame: /*i18n*/ { id: 'End clamp for a panel frame of {mm} mm' },
  noFrame: /*i18n*/ { id: 'End clamp as high as the panel frame: look at the panel' },
  braceEnd: /*i18n*/ { id: '{part}: the hole is {mm} mm from its end' },
  maker: /*i18n*/ { id: 'This part is of the maker of the rail. Fix it as the maker says.' },
  byEngineer: /*i18n*/ {
    id: 'Table {tables}: a joint is not on this drawing. An engineer draws it.',
  },
} as const;

const HEAD = {
  bolts: /*i18n*/ { id: 'Bolts' },
  bolt: /*i18n*/ { id: 'Bolt' },
  joint: /*i18n*/ { id: 'Joint' },
  nm: /*i18n*/ { id: 'Nm' },
  maker: /*i18n*/ { id: 'Maker' },
  plates: /*i18n*/ { id: 'Plates to make' },
  part: /*i18n*/ { id: 'Part' },
  mm: /*i18n*/ { id: 'mm' },
  nos: /*i18n*/ { id: 'Nos' },
  fixings: /*i18n*/ { id: 'Rails to the roof' },
  feet: /*i18n*/ { id: 'Feet' },
  load: /*i18n*/ { id: 'On one leg' },
  concrete: /*i18n*/ { id: 'Concrete' },
} as const;

const partOf = (t: T, part: SteelBarKind): string => steelPartWord(t, part, 'one') ?? part;

export function drawingJointsWords(t: T, { number }: DrawingFigures): JointsWords {
  const turned = (nm: number | null) =>
    nm === null ? t(SAYS.byMaker) : t(SAYS.nm, { nm: number(nm) });
  const ofMany = (part: SteelPartName) => steelPartWord(t, part, 'other') ?? part;
  return {
    name: {
      foot: eachWord(t, FOOT),
      pair: (one, other) =>
        t(SAYS.pair, { one: partOf(t, one), other: inSentence(partOf(t, other)) }),
      clamp: eachWord(t, CLAMP),
      holder: ofMany,
    },
    bar: (part, size) => t(SAYS.bar, { part: partOf(t, part), size }),
    many: (count) => t(SAYS.many, { count }),
    waits: t(SAYS.waits),
    view: eachWord(t, VIEW),
    says: {
      block: (size, concrete) => t(SAYS.block, { size, concrete }),
      plate: (size, count, mm) => t(SAYS.plate, { size, count, mm }),
      cleatPlate: (size, count, mm) => t(SAYS.cleatPlate, { size, count, mm }),
      angle: (size, mm) => t(SAYS.angle, { size, mm }),
      angleHoles: (mm) => t(SAYS.angleHoles, { mm }),
      splice: (size, mm) => t(SAYS.splice, { size, mm }),
      sleeve: (size, mm) => t(SAYS.sleeve, { size, mm }),
      bolts: (of, count, name, nm) => t(BOLTS[of], { count, name, nm: turned(nm) }),
      boltsIn: (part, count, name, nm) =>
        t(SAYS.boltsIn, { part: partOf(t, part), count, name, nm: turned(nm) }),
      washer: (side, thick) => t(SAYS.washer, { side, thick }),
      slotWasher: (side, thick) => t(SAYS.slotWasher, { side, thick }),
      holes: (part, mm) => t(SAYS.holes, { part: partOf(t, part), mm }),
      slots: (part, wide, long) => t(SAYS.slots, { part: partOf(t, part), wide, long }),
      weld: eachWord(t, WELD),
      tied: (count, mm, deep) => t(SAYS.tied, { count, mm, deep }),
      ...{ grout: t(SAYS.grout), crush: t(SAYS.crush), byMaker: t(SAYS.maker) },
      soil: (mm) => t(SAYS.soil, { mm }),
      gap: (mm) => t(SAYS.gap, { mm }),
      out: (mm) => t(SAYS.out, { mm }),
      frame: (mm) => (mm === null ? t(SAYS.noFrame) : t(SAYS.frame, { mm })),
      braceEnd: (part, mm) => t(SAYS.braceEnd, { part: partOf(t, part), mm }),
    },
    bolts: {
      ...{ title: t(HEAD.bolts), bolt: t(HEAD.bolt), joint: t(HEAD.joint) },
      ...{ nm: t(HEAD.nm), maker: t(HEAD.maker) },
    },
    plates: {
      ...{ title: t(HEAD.plates), part: t(HEAD.part), mm: t(HEAD.mm), nos: t(HEAD.nos) },
      name: eachWord(t, PIECE),
    },
    fixings: { title: t(HEAD.fixings), name: ofMany },
    feet: { title: t(HEAD.feet), load: t(HEAD.load), concrete: t(HEAD.concrete) },
    notes: {
      ...eachWord(t, NOTES),
      byEngineer: (tables) => t(SAYS.byEngineer, { tables }),
    },
  };
}
