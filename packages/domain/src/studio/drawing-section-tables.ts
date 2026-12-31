import { standsOf } from './drawing-ga-parts';
import type { SteelAsked } from './drawing-loads-seen';
import type { TablePlaced } from './drawing-placed';
import type { PlanAsk } from './drawing-plan';
import { crossingsOf, type SectionCut, spansIn } from './drawing-section-cut';
import { type FromSide, fromSide } from './drawing-side';
import {
  type BoxCorners,
  blocksShared,
  cornersTo,
  panelBoxes,
  type SteelBox,
  sidesOf,
  steelBoxes,
  stepOf,
} from './drawing-steel-boxes';
import { fromFloorUp, type SteelSeen } from './drawing-steel-looks';
import { type Across, outlineOf } from './drawing-view';
import { madeNothing } from './steel-counted';
import { FOOT_SPOT_KINDS, type SteelRowMade } from './steel-maker';

/** The tables that a section runs through, each with the one frame of its steel that stands next to the cut. */

export interface TableCut {
  readonly table: TablePlaced;
  /** Its rows of panels that the cut runs through: a tent has two. */
  readonly rows: readonly TablePlaced[];
  readonly steel: 'made' | 'by_engineer' | 'no_steel';
  /** Where it begins and ends along the cut, read from above. */
  readonly from: number;
  readonly to: number;
  /** Its low edge and its high one over the floor. */
  readonly lowM: number;
  readonly highM: number;
  readonly parts: readonly SteelSeen[];
}

interface BoxFar {
  readonly box: SteelBox;
  readonly corners: BoxCorners<FromSide>;
  readonly from: number;
  readonly to: number;
}

const farOf =
  (upDeg: number) =>
  (box: SteelBox): BoxFar => {
    const see = fromSide(upDeg);
    const corners = cornersTo(box.corners, ([east, north, up]) => see({ east, north, up }));
    const far = corners.map(({ farM }) => farM);
    return { box, corners, from: Math.min(...far), to: Math.max(...far) };
  };

const seenAs = ({ box, from }: BoxFar, points: readonly Across[]): SteelSeen => ({
  ...{ box, ring: outlineOf(points), farM: from },
});

/** A box where the cut runs through it, else as it stands. */
function boxSeen(far: BoxFar, atM: number): SteelSeen {
  const { corners, from, to } = far;
  if (from >= atM || to <= atM) return seenAs(far, corners);
  return seenAs(far, crossingsOf(sidesOf(corners), atM));
}

/** Half as deep as the parts of one frame stand one behind the other. */
const FRAME_M = 0.3;

/** Blocks and plates can be deeper than a frame: they are of it where its legs stand on them. */
const FEET: ReadonlySet<SteelBox['of']> = new Set(FOOT_SPOT_KINDS);

/**
 * The parts of one frame of a table's steel and the bars that run through the cut: the next frame behind the cut or,
 * with none there, the last one before it.
 */
function frameNext(all: readonly BoxFar[], atM: number): readonly BoxFar[] {
  const stands = new Set(standsOf(all.map(({ box }) => box)));
  const places = all.flatMap(({ box, from, to }) => (stands.has(box) ? [(from + to) / 2] : []));
  const behind = places.filter((at) => at >= atM);
  const next = behind.length > 0 ? Math.min(...behind) : Math.max(...places);
  return all.filter(
    ({ box, from, to }) =>
      (from < atM && to > atM) ||
      (from >= next - FRAME_M && to <= next + FRAME_M) ||
      (FEET.has(box.of) && from <= next && to >= next),
  );
}

/** The panel nearest to the cut in each line of a table: the lines of one table need not stand in columns. */
function panelsNext(all: readonly BoxFar[], atM: number): readonly BoxFar[] {
  const lined = all.map((panel) => {
    const rights = panel.corners.map(({ right }) => right);
    const [from, to] = [Math.min(...rights), Math.max(...rights)];
    const away = Math.max(0, panel.from - atM, atM - panel.to);
    return { panel, from, to, away };
  });
  const next: typeof lined = [];
  for (const one of lined.sort((a, b) => a.away - b.away)) {
    const middle = (one.from + one.to) / 2;
    if (!next.some(({ from, to }) => middle > from && middle < to)) next.push(one);
  }
  return next.map(({ panel }) => panel);
}

/** The tables of one pergola stand on the posts of its first one. */
const postsIn = ({ postsOf, rows }: SteelRowMade): string => postsOf ?? rows[0] ?? '';

type Framed = Pick<TableCut, 'steel' | 'parts'>;

/** One frame of the steel under each of the crossed tables. */
function framesOf(
  steel: SteelAsked | null,
  tables: readonly TablePlaced[],
  crossed: ReadonlySet<string>,
  { upDeg, atM }: SectionCut,
): ReadonlyMap<string, Framed> {
  const frames = new Map<string, Framed>();
  if (steel === null) return frames;
  const { made, byEngineer } = steel;
  const shared = blocksShared(made);
  const crossedIn = ({ rows }: SteelRowMade) => rows.find((id) => crossed.has(id));
  const over = new Map<string, string>();
  for (const row of made.rows) {
    const id = crossedIn(row);
    if (id !== undefined && !over.has(postsIn(row))) over.set(postsIn(row), id);
  }
  const placed = new Map(tables.map(({ row }) => [row.id, row]));
  const far = farOf(upDeg);
  made.rows.forEach((row, at) => {
    const id = crossedIn(row) ?? (row.postsOf === undefined ? over.get(postsIn(row)) : undefined);
    if (id === undefined) return;
    if (byEngineer.includes(at)) {
      frames.set(id, { steel: 'by_engineer', parts: [] });
      return;
    }
    // A table on another's posts may have no part of its own.
    if (row.postsOf === undefined && madeNothing(made, row)) return;
    const step = stepOf(steel, placed.get(row.rows[0] ?? ''));
    const boxes = steelBoxes(made, row, shared, step).map(far);
    const seen = frameNext(boxes, atM).map((box) => boxSeen(box, atM));
    frames.set(id, { steel: 'made', parts: [...(frames.get(id)?.parts ?? []), ...seen] });
  });
  return frames;
}

/** The panels of one table this near each other are not two. */
const JOINT_M = 0.1;

/** What has one number and no room between is one table. */
function wholeTables(cuts: readonly TableCut[]): readonly TableCut[] {
  const whole: TableCut[] = [];
  for (const cut of cuts) {
    const last = whole.at(-1);
    if (last?.table.number !== cut.table.number || cut.from - last.to > JOINT_M) {
      whole.push(cut);
      continue;
    }
    whole[whole.length - 1] = {
      ...{ table: last.table, rows: [...last.rows, ...cut.rows] },
      ...{ from: last.from, to: Math.max(last.to, cut.to) },
      // The steel of a table with two rows is listed with one of them.
      steel: last.steel === 'no_steel' ? cut.steel : last.steel,
      ...{ lowM: Math.min(last.lowM, cut.lowM), highM: Math.max(last.highM, cut.highM) },
      parts: fromFloorUp([...last.parts, ...cut.parts]),
    };
  }
  return whole;
}

const BARE: Framed = { steel: 'no_steel', parts: [] };

/** Every table that the cut runs through, from left to right. */
export function tablesCut(
  { document, scene, tables }: PlanAsk,
  steel: SteelAsked | null,
  cut: SectionCut,
): readonly TableCut[] {
  const crossed = tables.flatMap((table) => {
    const spans = spansIn(table.ring, cut);
    const [first, last] = [spans[0], spans.at(-1)];
    return first === undefined || last === undefined
      ? []
      : [{ table, from: first[0], to: last[1] }];
  });
  const frames = framesOf(steel, tables, new Set(crossed.map(({ table }) => table.row.id)), cut);
  const far = farOf(cut.upDeg);
  const cuts = crossed
    .map(({ table, from, to }): TableCut => {
      const panels = panelsNext(panelBoxes(document, scene, table).map(far), cut.atM);
      const { steel: stands, parts } = frames.get(table.row.id) ?? BARE;
      return {
        ...{ table, rows: [table], steel: stands, from, to },
        ...{ lowM: table.row.low.metres, highM: table.highM },
        parts: fromFloorUp([...parts, ...panels.map((panel) => boxSeen(panel, cut.atM))]),
      };
    })
    .sort((a, b) => a.from - b.from);
  return wholeTables(cuts);
}
