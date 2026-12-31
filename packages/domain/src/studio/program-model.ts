import type { StudioDocument } from './document';
import { planOf } from './drawing-planned';
import {
  type BoxCorners,
  type blocksShared,
  panelBoxes,
  type SteelBox,
  sidesAlong,
  steelBoxes,
  stepOf,
} from './drawing-steel-boxes';
import type { ProgramAsk } from './program-ask';
import type { ProgramColour } from './program-colours';
import {
  type Placing,
  type ProgramGroup,
  type ProgramPart,
  type ProgramShape,
  partsIn,
} from './program-parts';
import { sectionSolid, UNIT_BOX } from './program-solids';
import { housesIn, standsOf, walksIn } from './program-standing';
import type { ProgramWords } from './program-words';
import {
  barKindOf,
  barSizeKey,
  cross3,
  dot3,
  minus3,
  placesIn,
  plus3,
  pointOf,
  type SteelMade,
  sizeAt,
  type V3,
} from './steel-maker';
import { steelSectionName } from './steel-section-name';

/**
 * A design in 3D as another program reads it, in metres: a point is east, north and up from the pin of the site and
 * the ground there.
 */

/** Over this many bars each one is a plain box: a viewer on a phone opens no more. */
const TRUE_BARS = 8000;

const placeOfBox = ([a, b, , d, e]: BoxCorners): Placing => {
  const [long, wide, high] = [minus3(b, a), minus3(d, a), minus3(e, a)];
  // Its ways in the order that keeps its inside in.
  return dot3(cross3(long, wide), high) > 0 ? [long, wide, high, a] : [wide, long, high, a];
};

const CONCRETE: ReadonlySet<SteelBox['of']> = new Set<SteelBox['of']>(['block', 'cap']);

const boxPart = (
  { of, corners }: SteelBox,
  shape: ProgramShape,
  words: ProgramWords,
): ProgramPart => ({
  ...{ shape, at: placeOfBox(corners) },
  name: of === 'panel' ? words.panel : words.part(of),
  colour: of === 'panel' ? 'panel' : ((CONCRETE.has(of) ? 'concrete' : 'steel') as ProgramColour),
});

/** The bar `i` of the answer with its true section, one shape for all bars of a size; `null`: it has no section. */
function trueBar(
  made: SteelMade,
  i: number,
  step: V3,
  shapes: Map<number, ProgramShape>,
  words: ProgramWords,
): ProgramPart | null {
  const { bars } = made;
  const key = barSizeKey(bars, i);
  const size = sizeAt(made, key);
  const kind = barKindOf(bars.kind[i] as number);
  if (size === undefined || kind === null) return null;
  const shape = shapes.get(key) ?? { name: steelSectionName(size), solid: sectionSolid(size) };
  shapes.set(key, shape);
  const from = pointOf(bars.from, i);
  const way = minus3(pointOf(bars.to, i), from);
  const [, across, up] = sidesAlong(way, pointOf(bars.up, i));
  return {
    ...{ name: words.part(kind), shape, colour: 'steel' },
    at: [across, up, way, plus3(from, step)],
  };
}

export interface ProgramModel {
  readonly house: readonly ProgramGroup[];
  readonly things: readonly ProgramPart[];
  readonly walks: readonly ProgramPart[];
  /** Each by the name of its table. */
  readonly panels: readonly ProgramGroup[];
  readonly steel: readonly ProgramGroup[];
}

const NOT_SHARED: ReturnType<typeof blocksShared> = new Map();

/** The steel of each table, by its number. */
function steelIn(
  document: StudioDocument,
  { steel }: ProgramAsk,
  numbers: ReadonlyMap<string, number>,
  words: ProgramWords,
): readonly ProgramGroup[] {
  if (steel === null) return [];
  const { made } = steel;
  const shapes = new Map<number, ProgramShape>();
  const plain: ProgramShape = { name: words.steel, solid: UNIT_BOX };
  const rows = new Map(document.panels?.rows.map((row) => [row.id, row]));
  const isTrue = made.bars.count <= TRUE_BARS;
  return made.rows.map(({ rows: [lead = ''], index, bars, spots }) => {
    const row = rows.get(lead);
    const step = stepOf(steel, row);
    const places = placesIn(bars);
    const shaped = isTrue ? places.map((i) => trueBar(made, i, step, shapes, words)) : [];
    const rest = places.filter((_, nth) => !shaped[nth]);
    // A block that two tables share is in the group of its own table alone.
    const boxes = [
      ...steelBoxes(made, { index, spots, bars: [0, 0] }, NOT_SHARED, step),
      ...rest.flatMap((i) =>
        steelBoxes(made, { index, spots: [0, 0], bars: [i, i + 1] }, NOT_SHARED, step),
      ),
    ];
    const number = numbers.get(lead);
    return {
      ...{ name: number === undefined ? words.steel : words.table(number), groups: [] },
      parts: [
        ...shaped.flatMap((part) => part ?? []),
        ...boxes.map((box) => boxPart(box, plain, words)),
      ],
    };
  });
}

export function programModelOf(ask: ProgramAsk, words: ProgramWords): ProgramModel {
  const plan = planOf(ask);
  const { document, scene, tables } = plan;
  const panel: ProgramShape = { name: words.panel, solid: UNIT_BOX };
  const numbers = new Map(tables.map(({ row, number }) => [row.id, number]));
  return {
    house: housesIn(plan, words),
    things: standsOf(plan, words).flatMap(({ parts }) => parts),
    walks: walksIn(plan, words),
    panels: tables.map((table) => ({
      ...{ name: words.table(table.number), groups: [] },
      parts: panelBoxes(document, scene, table).map((box) => boxPart(box, panel, words)),
    })),
    steel: steelIn(document, ask, numbers, words),
  };
}

/** The groups that a person finds in the other program; one with nothing in it is not there. */
export function programGroupsOf(
  { house, things, walks, panels, steel }: ProgramModel,
  words: ProgramWords,
): readonly ProgramGroup[] {
  const groups: readonly ProgramGroup[] = [
    { name: words.house, parts: [], groups: house },
    { name: words.things, parts: things, groups: [] },
    { name: words.panels, parts: [], groups: panels },
    { name: words.steel, parts: [], groups: steel },
    { name: words.walkways, parts: walks, groups: [] },
  ];
  return groups.filter((group) => partsIn([group]).length > 0);
}
