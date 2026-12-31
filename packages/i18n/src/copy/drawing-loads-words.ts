import type { TranslatedText } from '@raylinea/contracts';
import type { LoadsWords, Presses, StandsOn } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import type { DrawingFigures } from './drawing-figures';
import { roofMaterialWord } from './studio-roof-list';
import { shapeWord } from './studio-sheet';

type T = Translator['t'];
type Words<Name extends string> = Readonly<Record<Name, { readonly id: string }>>;

/** What the loads sheet says: the weight on each leg, each table and each roof, for the engineer. */

const EACH: Words<StandsOn> = {
  leg: /*i18n*/ { id: 'Weight on each leg, in kg' },
  post: /*i18n*/ { id: 'Weight on each post, in kg' },
  foot: /*i18n*/ { id: 'Weight on each foot, in kg' },
};
const HEAVIEST: Words<StandsOn> = {
  leg: /*i18n*/ { id: 'Heaviest leg of each table, in kg' },
  post: /*i18n*/ { id: 'Heaviest post of each table, in kg' },
  foot: /*i18n*/ { id: 'Heaviest foot of each table, in kg' },
};
const BESIDE: Words<StandsOn> = {
  leg: /*i18n*/ { id: 'The number stands beside its leg.' },
  post: /*i18n*/ { id: 'The number stands beside its post.' },
  foot: /*i18n*/ { id: 'The number stands beside its foot.' },
};
const LEAST: Words<StandsOn> = {
  leg: /*i18n*/ { id: 'Least leg' },
  post: /*i18n*/ { id: 'Least post' },
  foot: /*i18n*/ { id: 'Least foot' },
};
const MOST: Words<StandsOn> = {
  leg: /*i18n*/ { id: 'Most leg' },
  post: /*i18n*/ { id: 'Most post' },
  foot: /*i18n*/ { id: 'Most foot' },
};

const HEAD = {
  tooMany: /*i18n*/ { id: 'Too many tables for a number each. The list has the kilos.' },
  counts: /*i18n*/ { id: 'Panels and steel.' },
  countsWalks: /*i18n*/ { id: 'Panels, steel and raised walkways.' },
  block: /*i18n*/ { id: 'Add {kg} for the block under it.' },
  blockSome: /*i18n*/ { id: 'Add {kg} where a block is under it.' },
  range: /*i18n*/ { id: '{low} to {high}' },
  only: /*i18n*/ { id: 'The app gives the weights. It does not say “strong enough”.' },
} as const;

const TABLES = {
  title: /*i18n*/ { id: 'Each table, in kg' },
  table: /*i18n*/ { id: 'Table' },
  panels: /*i18n*/ { id: 'Panels' },
  steel: /*i18n*/ { id: 'Steel' },
  blocks: /*i18n*/ { id: 'Blocks' },
  walks: /*i18n*/ { id: 'Walkways' },
  weights: /*i18n*/ { id: 'Weights' },
  all: /*i18n*/ { id: 'All' },
  over: /*i18n*/ { id: 'Over {sum}' },
  noSteel: /*i18n*/ { id: 'No steel' },
  byEngineer: /*i18n*/ { id: 'Engineer' },
  next: /*i18n*/ { id: 'Each table, in kg: see the next sheets' },
} as const;

const ROOFS = {
  title: /*i18n*/ { id: 'Each roof' },
  roof: /*i18n*/ { id: 'Roof' },
  area: /*i18n*/ { id: 'Area' },
  weight: /*i18n*/ { id: 'Weight' },
  heaviest: /*i18n*/ { id: 'Heaviest foot' },
} as const;

const TAKES: Words<Presses> = {
  block: /*i18n*/ { id: 'The heaviest block, with its load: {kg} on {size}.' },
  share: /*i18n*/ {
    id: 'The heaviest leg on a joined block, with its share of the block: {kg} on {size}.',
  },
  plate: /*i18n*/ { id: 'The heaviest base plate: {kg} on {size}.' },
  foot: /*i18n*/ { id: 'The heaviest foot: {kg}.' },
};

const UNDER = {
  title: /*i18n*/ { id: 'Under one foot' },
  presses: /*i18n*/ { id: 'That is {load} right under it.' },
  size: /*i18n*/ { id: '{wide} × {deep}' },
} as const;

const FILL = {
  title: /*i18n*/ { id: 'The engineer fills this' },
  pressure: /*i18n*/ { id: 'Wind pressure, kN/m²' },
  lift: /*i18n*/ { id: 'Wind lifts one foot with, kN' },
  holds: /*i18n*/ { id: 'One foot holds, kN' },
  slab: /*i18n*/ { id: 'The roof can carry, kN/m²' },
  ground: /*i18n*/ { id: 'The ground can carry, kN/m²' },
  quake: /*i18n*/ { id: 'Earthquake check' },
  result: /*i18n*/ { id: 'Result' },
  signed: /*i18n*/ { id: 'Name, licence no., sign, date' },
} as const;

const PLACE = {
  title: /*i18n*/ { id: 'The place' },
  height: /*i18n*/ { id: 'Height of the roof' },
} as const;

const ROOF = {
  title: /*i18n*/ { id: 'The roof' },
  kind: /*i18n*/ { id: 'Kind' },
  thick: /*i18n*/ { id: 'Slab thickness' },
  age: /*i18n*/ { id: 'Age of the house' },
  ask: /*i18n*/ { id: 'Not known: ask' },
  unchecked: /*i18n*/ { id: '{fact}, not checked' },
  is: /*i18n*/ { id: '{shape}, {material}' },
} as const;

const MATERIAL = {
  title: /*i18n*/ { id: 'Materials' },
  steel: /*i18n*/ { id: 'Steel' },
  aluminium: /*i18n*/ { id: 'Aluminium' },
  sections: /*i18n*/ { id: 'Sections' },
  zinc: /*i18n*/ { id: 'Zinc' },
  block: /*i18n*/ { id: 'Concrete block' },
  bolts: /*i18n*/ { id: 'Bolts' },
  panel: /*i18n*/ { id: 'One panel' },
  concrete: /*i18n*/ { id: '{grade}, {kg}' },
} as const;

const NOTE = {
  nothingElse: /*i18n*/ { id: 'No wind, no rain and no people are in these numbers.' },
  lift: /*i18n*/ {
    id: 'The blocks are not checked against wind lift. A corner can be pulled up harder than its block weighs.',
  },
  walks: /*i18n*/ { id: 'A raised walkway is in the number of each leg that carries it.' },
  perM2: /*i18n*/ { id: 'kg/m² of a table: all its kilos, over the ground its panels cover.' },
  perM2Roof: /*i18n*/ { id: 'kg/m² of a roof: over the whole roof.' },
  engineer: /*i18n*/ { id: 'This sheet goes to the engineer.' },
  change: /*i18n*/ { id: 'A change of a table changes this sheet and needs a new sign.' },
  noPanelKg: /*i18n*/ {
    id: 'Table {tables}: the datasheet of the panel has no weight. The numbers are without the panels.',
  },
  weights: /*i18n*/ {
    id: 'Table {tables}: the weights are in the table, not in the number of a foot.',
  },
  noWeights: /*i18n*/ {
    id: 'Table {tables}: the weights on the frame are not known. They are not in the numbers.',
  },
  noSteel: /*i18n*/ { id: 'Table {tables}: no steel yet, so not in the sums.' },
  byEngineer: /*i18n*/ {
    id: 'Table {tables}: an engineer draws the steel, so it is not in the sums.',
  },
  apart: /*i18n*/ { id: 'Walkways that no leg carries weigh {kg} more.' },
} as const;

const WHOLE = { maximumFractionDigits: 0 };
const TENTHS = { maximumFractionDigits: 1 };

/** Each word of a list of them. */
const each = <Name extends string>(t: T, words: Words<Name>) =>
  Object.fromEntries(
    Object.entries<{ readonly id: string }>(words).map(([name, word]) => [name, t(word)]),
  ) as Record<Name, TranslatedText>;

export function drawingLoadsWords(t: T, say: DrawingFigures): LoadsWords {
  const { unit, length, lengthUnit, area } = say;
  const kg = (value: number) => assembled(unit(value, 'kg', TENTHS));
  const whole = (value: number) => unit(value, 'kg', WHOLE);
  const { tooMany, only } = HEAD;
  const { noSteel, byEngineer, next, title, over, ...heads } = TABLES;
  return {
    each: (on) => t(EACH[on]),
    heaviest: (on) => t(HEAVIEST[on]),
    ...{ tooMany: t(tooMany), only: t(only) },
    counts: (walks) => t(walks ? HEAD.countsWalks : HEAD.counts),
    blocksCome: (least, most, all) =>
      t(all ? HEAD.block : HEAD.blockSome, {
        kg:
          least === most
            ? whole(least)
            : t(HEAD.range, { low: say.number(least), high: whole(most) }),
      }),
    beside: (on) => t(BESIDE[on]),
    kg,
    tables: {
      ...{ title: t(title), heads: each(t, heads), perM2: assembled('kg/m²') },
      over: (sum) => t(over, { sum }),
      least: (on) => t(LEAST[on]),
      most: (on) => t(MOST[on]),
      ...{ noSteel: t(noSteel), byEngineer: t(byEngineer) },
      next: t(next),
    },
    roofs: {
      title: t(ROOFS.title),
      heads: { roof: t(ROOFS.roof), area: t(ROOFS.area), weight: t(ROOFS.weight) },
      heaviest: t(ROOFS.heaviest),
      onEach: (kgM2) => assembled(`${kgM2} kg/m²`),
    },
    under: {
      title: t(UNDER.title),
      takes: (of, load, size) => t(TAKES[of], { kg: whole(load), size: size ?? '' }),
      presses: (load) => t(UNDER.presses, { load: unit(load, 'kg/m²', WHOLE) }),
      size: (long, wide) => t(UNDER.size, { wide: length(long), deep: lengthUnit(wide) }),
      area,
    },
    fill: each(t, FILL),
    place: each(t, PLACE),
    roof: {
      ...{ title: t(ROOF.title), kind: t(ROOF.kind), thick: t(ROOF.thick) },
      ...{ age: t(ROOF.age), ask: t(ROOF.ask) },
      is: (shape, material, name) =>
        t(ROOF.is, {
          shape: shapeWord(t, shape),
          material: name ?? roofMaterialWord(t, material),
        }),
      slab: (mm) => assembled(unit(mm, 'mm', WHOLE)),
      unchecked: (fact) => t(ROOF.unchecked, { fact }),
    },
    materials: {
      ...{ title: t(MATERIAL.title), steel: t(MATERIAL.steel), aluminium: t(MATERIAL.aluminium) },
      ...{ sections: t(MATERIAL.sections), zinc: t(MATERIAL.zinc), block: t(MATERIAL.block) },
      ...{ bolts: t(MATERIAL.bolts), panel: t(MATERIAL.panel) },
      um: (um) => assembled(unit(um, 'µm', WHOLE)),
      concrete: (grade, weighs) => t(MATERIAL.concrete, { grade, kg: weighs }),
    },
    notes: {
      ...{ nothingElse: t(NOTE.nothingElse), lift: t(NOTE.lift), walks: t(NOTE.walks) },
      ...{ perM2: t(NOTE.perM2), perM2Roof: t(NOTE.perM2Roof) },
      ...{ engineer: t(NOTE.engineer), change: t(NOTE.change) },
      noPanelKg: (tables) => t(NOTE.noPanelKg, { tables }),
      weights: (tables) => t(NOTE.weights, { tables }),
      noWeights: (tables) => t(NOTE.noWeights, { tables }),
      noSteel: (tables) => t(NOTE.noSteel, { tables }),
      byEngineer: (tables) => t(NOTE.byEngineer, { tables }),
      apart: (load) => t(NOTE.apart, { kg: whole(load) }),
    },
  };
}
