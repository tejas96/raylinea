import {
  frameOfRow,
  type GroundPoint,
  type ModelPoint,
  type PanelRow,
  panelSizeOf,
  type RoofScene,
  type RowLay,
  ringBox,
  rowLayOf,
  type SplitBy,
  type SteelStepEvent,
  type SteelStepState,
  type StudioDocument,
  slabJointCutOf,
  steelSplitAtJoint,
  type WiringRules,
} from '@raylinea/domain';
import { type FaultInput, roofOnSlab, splitRoomed } from '@raylinea/domain/studio-kernel';
import { aKey } from '../client/creation-key';
import type { PanelsCommit } from './panels-commit';
import type { SteelTapsDrawn } from './steel-drawn';
import { rowNameOf } from './steel-number-of';
import type { SteelRowsMoves } from './steel-rows-moves-view';
import type { RowsSource } from './steel-rows-of';
import type { SteelSplitView } from './steel-rows-view';
import { floorUpAt } from './steel-walks-site-of';

/**
 * A row a marked slab joint crosses, offered as two: named by its number, with the
 * camera close on the joint there, the joint drawn and named on the floor and the gap the halves will
 * stand apart marked across it. Each row the joint crosses is asked once: the split leaves the joint in
 * the gap between the halves, so neither is crossed again.
 */

/** The joint's name hangs this far past the row's front edge, along the joint. */
const NAME_PAST_M = 0.8;
/** A joint almost along the row is followed no farther than this many times the way out. */
const SLANT_MOST = 2;

/** The cut a slab joint of its floor makes in a row, not said to be elsewhere; `null` with none. */
function rowCutOf(document: StudioDocument, row: PanelRow, notHere: readonly string[]) {
  const spec = document.panels?.kinds.find((kind) => kind.id === row.kind)?.spec;
  const size = spec === undefined ? null : panelSizeOf(spec, row.way);
  const floor = document.steel?.floors.find((one) => one.on === row.on && one.side === undefined);
  const roof = document.roofs.find((one) => one.id === row.on);
  // A roof made of sheets now has no slab to part: the joint marked before stays kept and is not asked.
  const slab = roof !== undefined && roofOnSlab(roof, document.steel?.floors);
  if (size === null || !slab) return null;
  const lay = rowLayOf(row, size);
  for (const [i, joint] of (floor?.joints ?? []).entries()) {
    const key = `${row.id}|${row.on}|${i}`;
    const cut = notHere.includes(key) ? null : slabJointCutOf(row, lay, joint);
    if (cut !== null) return { key, cut, joint, lay };
  }
  return null;
}

/**
 * Where the joint is named: along it from where it crosses the row, out past the row's front edge — the
 * side its low edge looks to, where the camera stands — and never past the joint's own end.
 */
function nameAt(row: PanelRow, lay: RowLay, joint: readonly GroundPoint[], at: GroundPoint) {
  const turn = (row.turnDeg * Math.PI) / 180;
  const front = { east: Math.sin(turn), north: Math.cos(turn) };
  const ends = joint.length < 2 ? [] : [joint[0] as GroundPoint, joint.at(-1) as GroundPoint];
  const [end] = ends
    .map((p) => ({ p, out: (p.east - at.east) * front.east + (p.north - at.north) * front.north }))
    .sort((a, b) => b.out - a.out);
  if (end === undefined || end.out <= 0) return at;
  const reach = Math.hypot(end.p.east - at.east, end.p.north - at.north);
  const outM = Math.min(
    reach,
    (lay.deepM / 2 + NAME_PAST_M) * Math.min(SLANT_MOST, reach / end.out),
  );
  const share = reach === 0 ? 0 : outM / reach;
  return {
    east: at.east + (end.p.east - at.east) * share,
    north: at.north + (end.p.north - at.north) * share,
  };
}

/** The ground the camera frames: `reachM` of the row each way from the joint, its depth, and the name. */
function boxOf(
  at: GroundPoint,
  along: GroundPoint,
  lay: RowLay,
  reachM: number,
  name: GroundPoint,
) {
  const across = { east: -along.north, north: along.east };
  const half = lay.deepM / 2;
  const corners = [-1, 1].flatMap((i) =>
    [-1, 1].map((j) => ({
      east: at.east + along.east * reachM * i + across.east * half * j,
      north: at.north + along.north * reachM * i + across.north * half * j,
    })),
  );
  return ringBox([...corners, name]);
}

/** What says whether a panel of a split row still fits. */
export type SplitRoom = Omit<FaultInput, 'document'>;

/** The design with the offered split, one of its halves or both giving way. */
function splitMade(
  document: StudioDocument,
  offer: Pick<SteelSplitView, 'row' | 'cut' | 'apartM'>,
  newId: string,
  rules: WiringRules,
  by: SplitBy,
): StudioDocument | null {
  const row = document.panels?.rows.find((one) => one.id === offer.row);
  const spec = document.panels?.kinds.find((kind) => kind.id === row?.kind)?.spec;
  const size = spec === undefined || row === undefined ? null : panelSizeOf(spec, row.way);
  if (row === undefined || size === null) return document;
  const lay = rowLayOf(row, size);
  return steelSplitAtJoint(document, row, lay, newId, offer.cut, offer.apartM, rules, by);
}

/** The first row with steel a marked slab joint crosses, not said to be elsewhere. */
export function splitOf(
  { document, made, facts }: RowsSource,
  notHere: readonly string[],
  { room, rules }: { readonly room: SplitRoom; readonly rules: WiringRules },
): SteelSplitView | null {
  const steel = document?.steel;
  if (document === null || steel === undefined || made === null) return null;
  const frameOf = frameOfRow(document);
  for (const own of steel.rows) {
    const row = document.panels?.rows.find((one) => one.id === own.row);
    const found = row === undefined ? null : rowCutOf(document, row, notHere);
    // A row's number is its steel's: the split waits until the maker has made it.
    const table = made.rows.findIndex((one) => one.rows.includes(own.row));
    if (row === undefined || found === null || table < 0) continue;
    const { cut, joint, lay } = found;
    const frame = frameOf(row.id);
    const label = nameAt(row, lay, joint, cut.at);
    // With no frame to read its spacing, two panels each way.
    const reachM = frame?.spanM.metres ?? 2 * (lay.size.alongM + lay.gapM);
    const offer = {
      row: row.id,
      cut: { first: cut.first, fromM: cut.fromM, toM: cut.toM },
      apartM: frame?.rules.splitGapM ?? facts.rules.splitGapM,
    };
    const roomed = splitRoomed(document, room, (by) =>
      splitMade(document, offer, `${row.id}:split`, rules, by),
    );
    return {
      ...offer,
      key: found.key,
      by: roomed?.by ?? 'both',
      off: roomed?.off ?? 0,
      name: rowNameOf(table),
      first: cut.first,
      second: row.across - cut.first,
      roof: row.on,
      joint,
      at: cut.at,
      along: cut.along,
      label,
      box: boxOf(cut.at, cut.along, lay, reachM, label),
    };
  }
  return null;
}

/**
 * The split's two acts: *Split it* — the Panels step's own split, one Undo step — and *The joint is not
 * here*, which asks the next row the joint crosses, if any.
 */
export function steelSplitMoves(context: {
  readonly state: SteelStepState;
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly commit: PanelsCommit;
  readonly editable: boolean;
  readonly source: () => RowsSource;
  /** The split asked for now, by the sheet that asks it. */
  readonly offered: () => SteelSplitView | null;
}): Pick<SteelRowsMoves, 'split' | 'notHere'> {
  return {
    split: () => {
      if (!context.editable) return;
      const offer = context.offered();
      if (offer === null) return;
      context.commit((now, rules) => splitMade(now, offer, aKey(), rules, offer.by));
    },
    notHere: () => {
      const offer = context.offered();
      if (offer !== null) context.dispatch({ type: 'not_here', key: offer.key });
    },
  };
}

/**
 * What the 3D shows while a split is asked: the joint on the roof's floor, its name, and the gap the
 * halves will stand apart, across it where it crosses the row. Drawn as the taps' marks are.
 */
export function steelSplitDrawnOf(
  document: StudioDocument,
  scene: RoofScene,
  split: SteelSplitView,
): SteelTapsDrawn | null {
  const roof = document.roofs.findIndex((one) => one.id === split.roof);
  if (roof < 0) return null;
  const up = (at: GroundPoint): ModelPoint => ({ ...at, up: floorUpAt(scene, roof, at) });
  const half = split.apartM / 2;
  // With one half giving way alone the gap lies on its side of the joint.
  const over = { both: 0, first: -half, second: half }[split.by];
  const side = (way: number) => ({
    east: split.at.east + split.along.east * (half * way + over),
    north: split.at.north + split.along.north * (half * way + over),
  });
  const lines = split.joint.flatMap((p, i) => {
    const next = split.joint[i + 1];
    return next === undefined ? [] : [[up(p), up(next)] as const];
  });
  return {
    points: [],
    lines,
    waits: null,
    grid: [],
    tapped: null,
    apart: { a: up(side(-1)), b: up(side(1)), metres: split.apartM },
    joint: up(split.label),
  };
}
