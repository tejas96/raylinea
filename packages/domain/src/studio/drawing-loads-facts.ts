import { type CoverAsk, placeRows } from './drawing-cover';
import { DRAWING_COLUMN } from './drawing-frame';
import { heightKnown, roofHeights } from './drawing-heights';
import { isMade } from './drawing-loads-lists';
import { tablesSaid } from './drawing-loads-plan';
import {
  type LoadsSeen,
  type SteelAsked,
  type TableKilos,
  type TableLoaded,
  walksOn,
} from './drawing-loads-seen';
import { type Block, type Fact, factsBlock, notesBlock, summed } from './drawing-tables';
import { wallsRound } from './drawing-things';
import { offSquare } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { roofOnSlab } from './panel-holds';
import { roofMaterialNow, roofShapeNow } from './roof-levels';
import { roofNameOf } from './roof-names';
import { floorOn } from './steel-card';
import { castM3At } from './steel-feet-blocks';
import { barSizeKey, boltAt, type SteelRowMade, sizeAt, spotBoltKey } from './steel-maker';
import { CONCRETE_KG_M3 } from './steel-notes';
import { steelFinishName, steelSectionName } from './steel-section-name';

/** What an engineer has to know with the weights: the place, the roof, the materials, and what is not counted. */

export interface LoadsAsk extends CoverAsk {
  readonly steel: SteelAsked;
  readonly upDeg: number;
  /** The concrete of a block, by its grade. */
  readonly concrete: string;
}

/** Past so many roofs that differ, a fact names none of them. */
const ROOFS_MAX = 3;

/** A fact of each roof: once where every roof has the same, else with the name of each that has one. */
function ofRoofs(
  { document }: Pick<LoadsAsk, 'document'>,
  roofs: readonly number[],
  [says, of]: readonly [string, (roof: number) => string | null],
  words: DrawingWords,
): readonly Fact[] {
  const values = roofs.flatMap((roof) => {
    const value = of(roof);
    return value === null ? [] : [{ roof, value }];
  });
  const [first] = values;
  if (first === undefined) return [];
  const alike = values.every(({ value }) => value === first.value);
  if (alike && values.length === roofs.length) return [[says, first.value]];
  if (values.length > ROOFS_MAX)
    return [[says, words.layout.ways(new Set(values.map(({ value }) => value)).size)]];
  return values.map(({ roof, value }): Fact => {
    const name = roofNameOf(document, roof);
    return [name === null ? says : `${says}, ${words.roof(name)}`, value];
  });
}

export function placeFacts(ask: LoadsAsk, roofs: readonly number[], words: DrawingWords): Block {
  const { place } = words.steel.loads;
  const { document, facts, scene } = ask;
  const heights = ofRoofs(
    ask,
    roofs,
    [
      place.height,
      (roof) => {
        const at = roofHeights(scene, roof);
        return at === null ? null : words.place.over(at, heightKnown(document, roof));
      },
    ],
    words,
  );
  const walls = wallsRound(document, roofs, facts, words, words.lengthUnit);
  const { wall, ways } = words.layout;
  return factsBlock(place.title, [
    ...placeRows(ask, words),
    ...(ask.mount === 'ground'
      ? []
      : [
          ...heights,
          ...(walls.length > ROOFS_MAX
            ? [[wall('wall', null), ways(walls.length)] as const]
            : walls),
        ]),
  ]);
}

/** What the roof is, and whether anyone checked it: the engineer asks for the rest. */
export function roofFacts(ask: LoadsAsk, roofs: readonly number[], words: DrawingWords): Block {
  const { document, facts } = ask;
  const { roof: says } = words.steel.loads;
  const floors = document.steel?.floors ?? [];
  const kind = (at: number) => {
    const roof = document.roofs[at];
    if (roof === undefined) return null;
    const material = roofMaterialNow(roof);
    const own = material === 'other' ? (roof.material?.name ?? null) : null;
    const is = says.is(roofShapeNow(roof, facts), material, own);
    return roof.material?.confirmed === true ? is : says.unchecked(is);
  };
  const thick = (at: number) => {
    const roof = document.roofs[at];
    if (roof === undefined || !roofOnSlab(roof, floors)) return null;
    const mm = floorOn(document, roof.id)?.slabMm;
    return mm?.setBy === 'person' ? says.unchecked(says.slab(mm.value)) : says.ask;
  };
  return factsBlock(says.title, [
    ...ofRoofs(ask, roofs, [says.kind, kind], words),
    ...ofRoofs(ask, roofs, [says.thick, thick], words),
    [says.age, says.ask],
  ]);
}

const once = <T>(all: readonly T[]): readonly T[] => [...new Set(all)];

/** So many sections or kinds of panel have their names on the sheet. */
const NAMES_MAX = 4;

/** The keys of a list, over the parts of some tables. */
const keysIn = <Key extends number>(
  ranges: readonly (readonly [number, number])[],
  of: (i: number) => Key,
): readonly Key[] => {
  const keys = new Set<Key>();
  for (const [from, to] of ranges) for (let i = from; i < to; i++) keys.add(of(i));
  return [...keys];
};

export type Material = 'metals' | 'sections' | 'zinc' | 'block' | 'bolts' | 'panel';

/** What the steel, its blocks and its bolts are, and what one panel weighs, over some tables of the design. */
export function materialsOf(
  { document, steel, concrete }: Pick<LoadsAsk, 'document' | 'steel' | 'concrete'>,
  words: DrawingWords,
  tables: readonly SteelRowMade[] = steel.made.rows,
): Readonly<Record<Material, readonly Fact[]>> {
  const { made } = steel;
  const { loads } = words.steel;
  const says = loads.materials;
  const [bars, spots] = [tables.map((table) => table.bars), tables.map((table) => table.spots)];
  const sizes = keysIn(bars, (i) => barSizeKey(made.bars, i)).flatMap(
    (key) => sizeAt(made, key) ?? [],
  );
  const grades = (metal: boolean) =>
    once(sizes.filter(({ mat }) => (mat === 'steel') === metal).map(({ grade }) => grade));
  const listed = (names: readonly string[]) => {
    const said = names.slice(0, NAMES_MAX).join('; ');
    const more = names.length - NAMES_MAX;
    return more > 0 ? words.andMore(said, more) : said;
  };
  const row = (name: string, values: readonly string[]): readonly Fact[] =>
    values.length === 0 ? [] : [[name, listed(values)]];
  const used = new Set(tables.map(({ frame }) => frame));
  const frames = (document.steel?.frames ?? []).filter(({ id }) => used.has(id));
  // Whole blocks, where the number of a leg on a joined one has its share.
  const blocks = spots.flatMap(([from, to]) =>
    Array.from({ length: to - from }, (_, i) => castM3At(made, from + i)).flatMap((m3) =>
      m3 === null ? [] : [Math.round(m3 * CONCRETE_KG_M3)],
    ),
  );
  const bolts = keysIn(spots, (i) => spotBoltKey(made.spots, i)).flatMap(
    (key) => boltAt(made, key) ?? [],
  );
  const rows = new Set(tables.flatMap((table) => table.rows));
  const kinds = new Set(
    (document.panels?.rows ?? []).flatMap(({ id, kind }) => (rows.has(id) ? [kind] : [])),
  );
  const panels = (document.panels?.kinds ?? []).filter(({ id }) => kinds.has(id));
  return {
    metals: [...row(says.steel, grades(true)), ...row(says.aluminium, grades(false))],
    sections: row(says.sections, once(sizes.map(steelSectionName))),
    zinc: row(
      says.zinc,
      // An aluminium frame has no zinc on it, whatever its frame says.
      grades(true).length === 0
        ? []
        : once(frames.flatMap(({ zincUm }) => (zincUm === null ? [] : [zincUm]))).map(says.um),
    ),
    block: row(
      says.block,
      blocks.length === 0 ? [] : [says.concrete(concrete, kilosRange(blocks, loads.kg))],
    ),
    bolts: row(says.bolts, once(bolts.map(({ finish }) => steelFinishName(finish)))),
    panel: row(
      says.panel,
      once(
        panels.map(({ spec }) =>
          spec.weightKg === null ? words.unknown : loads.kg(spec.weightKg),
        ),
      ),
    ),
  };
}

export function materialFacts(ask: LoadsAsk, words: DrawingWords): Block {
  const { metals, sections, zinc, block, bolts, panel } = materialsOf(ask, words);
  const facts = [...metals, ...sections, ...zinc, ...block, ...bolts, ...panel];
  return factsBlock(words.steel.loads.materials.title, facts);
}

const kilosRange = (all: readonly number[], kg: (kg: number) => string): string => {
  const [least, most] = [
    all.reduce((a, b) => Math.min(a, b)),
    all.reduce((a, b) => Math.max(a, b)),
  ];
  return least === most ? kg(least) : `${kg(least)}–${kg(most)}`;
};

/** What the numbers of a sheet's roofs count, and what they leave out. */
export function loadsNotes(
  ask: LoadsAsk,
  { tables, feet }: LoadsSeen,
  roofs: readonly number[],
  words: DrawingWords,
): Block {
  const { notes } = words.steel.loads;
  const { document, steel, upDeg } = ask;
  const apart = summed(roofs, (at) => steel.walksApartKg.get(document.roofs[at]?.id ?? '') ?? 0);
  const those = (is: (table: TableLoaded) => boolean, says: (tables: string) => string) => {
    const numbers = tables.filter(is).map(({ number }) => number);
    return numbers.length === 0 ? [] : [says(tablesSaid(numbers, words))];
  };
  const kilos = (is: (kilos: TableKilos) => boolean) => (table: TableLoaded) =>
    isMade(table) && is(table.kilos);
  const off = Math.abs(offSquare(upDeg));
  return notesBlock(
    words.notes,
    [
      notes.nothingElse,
      ...(feet.some(({ block }) => block > 0) ? [notes.lift] : []),
      ...those(
        kilos(({ panelKnown }) => !panelKnown),
        notes.noPanelKg,
      ),
      ...those(
        kilos(({ weights }) => weights !== null && weights > 0),
        notes.weights,
      ),
      ...those(
        kilos(({ weights }) => weights === null),
        notes.noWeights,
      ),
      ...those(({ kilos: own }) => own === 'by_engineer', notes.byEngineer),
      ...those(({ kilos: own }) => own === 'no_steel', notes.noSteel),
      ...(walksOn(feet, steel) ? [notes.walks] : []),
      ...(apart > 0 ? [notes.apart(Math.round(apart))] : []),
      notes.perM2,
      ...(ask.mount === 'ground' ? [] : [notes.perM2Roof]),
      notes.engineer,
      notes.change,
      ...(off < 0.1 ? [] : [words.offNorth(off)]),
    ],
    DRAWING_COLUMN.w,
  );
}
