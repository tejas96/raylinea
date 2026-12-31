import type { DrawingPart, SheetMark, Spot } from './drawing-marks';
import { flat, marksOf, type ShapeLook, shapesDrawn } from './drawing-pen';
import type { FromSide } from './drawing-side';
import type { SteelBox } from './drawing-steel-boxes';
import { type Across, outlineOf } from './drawing-view';
import type { V3 } from './steel-maker';

/** How the boxes of a table look from one side: each its outline, in the order that its view gives. */

/** How the parts of one kind are drawn. */
export interface PartLook extends Required<ShapeLook> {
  readonly of: DrawingPart;
}

const PANEL: PartLook = { ink: 'panel', fill: 'glass', wide: 0.2, of: 'panel' };
const LEG: PartLook = { ink: 'ink', fill: 'thin', wide: 0.2, of: 'leg' };
const RAFTER: PartLook = { ink: 'guard', fill: 'guard', wide: 0.1, of: 'steel' };
const PURLIN: PartLook = { ink: 'act', fill: 'act', wide: 0.1, of: 'steel' };
const BRACE: PartLook = { ink: 'soft', fill: 'soft', wide: 0.05, of: 'steel' };
const BLOCK: PartLook = { ink: 'ink', fill: 'thing', wide: 0.25, of: 'block' };
const PLATE: PartLook = { ink: 'ink', fill: 'ink', wide: 0.1, of: 'block' };
const FIXING: PartLook = { ink: 'ink', fill: 'sun', wide: 0.15, of: 'block' };

/** Each kind from the floor up, as a table is built: seen from above, the later lies over the earlier. */
const LOOKS = {
  ...{ block: BLOCK, cap: BLOCK, mat: PLATE, plate: PLATE },
  ...{ edge_flashing: FIXING, tray: FIXING, base: PURLIN, line_anchor: FIXING },
  ...{ hook: FIXING, bracket: FIXING, seam_clamp: FIXING, flashing: FIXING },
  ...{ roof_foot: FIXING, hanger: FIXING, under_rail: RAFTER },
  ...{ leg: LEG, post: LEG, brace: BRACE, cross: BRACE, knee: BRACE },
  ...{ beam: RAFTER, rafter: RAFTER, long: PURLIN, rail: PURLIN },
  ...{ short_rail: PURLIN, roof_rail: PURLIN, cable: BRACE, purlin: PURLIN },
  ...{ rod: BRACE, shield: BRACE, gutter: BRACE, downpipe: BRACE, panel: PANEL },
} as const satisfies Record<SteelBox['of'], PartLook>;

const FROM_FLOOR = Object.keys(LOOKS) as readonly SteelBox['of'][];
const LAYERS: ReadonlyMap<SteelBox['of'], number> = new Map(FROM_FLOOR.map((of, i) => [of, i]));

/** How a part is drawn. */
export const lookOf = (of: SteelBox['of']): PartLook => LOOKS[of];

/** How high in its table a part lies, from the floor up. */
export const layerOf = ({ of }: Pick<SteelBox, 'of'>): number => LAYERS.get(of) ?? 0;

/** The parts that a legend names, from the top down: braces, plates and the like stay without a row. */
export const LEGEND_PARTS: readonly SteelBox['of'][] = [...FROM_FLOOR]
  .reverse()
  .filter((of) => lookOf(of) !== BRACE && lookOf(of) !== PLATE);

/** A box as a person sees it from one side. */
export interface SteelSeen {
  readonly box: SteelBox;
  readonly ring: readonly Across[];
  /** How far away its nearest point is. */
  readonly farM: number;
}

/** What a person sees of some boxes; `sight`: where a point stands for them. */
export const seenFrom = (
  boxes: readonly SteelBox[],
  sight: (at: V3) => FromSide,
): readonly SteelSeen[] =>
  boxes.map((box) => {
    const seen = box.corners.map(sight);
    return { box, ring: outlineOf(seen), farM: Math.min(...seen.map(({ farM }) => farM)) };
  });

/** What lies farthest first: a drawing puts the later over the earlier. */
export const farthestFirst = (seen: readonly SteelSeen[]): readonly SteelSeen[] =>
  [...seen].sort((a, b) => b.farM - a.farM);

/** What lies lowest in its table first. */
export const fromFloorUp = (seen: readonly SteelSeen[]): readonly SteelSeen[] =>
  [...seen].sort((a, b) => layerOf(a.box) - layerOf(b.box));

/** Two parts this near one depth are drawn as one mark. */
const LEVEL_M = 0.001;

/** The parts in their places on the paper, the first of the list under the others; of two alike the later stands. */
export function steelDrawn(
  seen: readonly SteelSeen[],
  spot: (at: Across) => Spot,
  looks: (of: SteelBox['of']) => PartLook = lookOf,
): readonly SheetMark[] {
  const taken = new Set<string>();
  const shown = [...seen].reverse().flatMap(({ box, ring, farM }) => {
    const spots = ring.map(spot);
    const look = looks(box.of);
    const key = `${look.ink} ${look.of} ${flat(spots).join(' ')}`;
    if (taken.has(key)) return [];
    taken.add(key);
    return [{ look, farM, spots }];
  });
  const marks: { look: PartLook; farM: number; rings: (readonly Spot[])[] }[] = [];
  for (const { look, farM, spots } of shown.reverse()) {
    const last = marks.at(-1);
    if (last?.look === look && Math.abs(last.farM - farM) < LEVEL_M) last.rings.push(spots);
    else marks.push({ look, farM, rings: [spots] });
  }
  return marks.flatMap(({ look, rings }) => marksOf(look.of, [shapesDrawn(look, rings)]));
}
