import {
  floorOn,
  type GroundPoint,
  type ModelPoint,
  type ReadyAsk,
  type RoofScene,
  type SteelFloor,
  type SteelTap,
  type StudioDocument,
} from '@raylinea/domain';
import { type SteelTapLines, steelTapLinesOf } from '@raylinea/domain/studio-kernel';
import type { SteelTapsDrawn } from './steel-drawn';
import { floorUpAt } from './steel-walks-site-of';

/**
 * What the 3D shows of the roofs being tapped: each drain,
 * beam, rib or lap tapped as a point, each slab joint or house end as a line, the first tap of a line
 * until its second; the purlins a line of screws gives and the ribs or laps beside one tapped, with
 * "You tapped here" on the line or point the finger gave and the spacing to the next. All of it is read
 * from the floor itself, so an Undo shows at once.
 */

/** The kind of tap whose sheet is open: what its roofs' floors show while the sheet stands. */
export interface SteelTapsShown {
  readonly tap: SteelTap;
  readonly on: readonly string[];
}

/** The questions whose sheet shows what a tap gave on its roofs, by the kind of tap that gives it. */
const ASK_TAPS: Readonly<Partial<Record<ReadyAsk, SteelTap>>> = {
  purlins: 'screws',
  purlin_kind: 'screws',
  ribs: 'ribs',
  rib_wide: 'ribs',
  sheet_mm: 'ribs',
  seams: 'ribs',
};

/**
 * What a question's sheet shows of its roofs' floors (`R02`, `R15`): the purlins' sheet the purlins a
 * line of screws gave, the ribs' sheet the ribs; `null` for any other question.
 */
export function steelTapsAskedOf(ask: ReadyAsk, on: readonly string[]): SteelTapsShown | null {
  const tap = ASK_TAPS[ask];
  return tap === undefined ? null : { tap, on };
}

/** The lines a kind of tap gives across its roof: a line of screws its purlins, a rib or a lap its own. */
const LINES_OF: Readonly<Partial<Record<SteelTap, SteelTapLines>>> = {
  screws: 'purlins',
  ribs: 'ribs',
  rib: 'ribs',
  lap: 'laps',
};

/** What a floor keeps of a kind of tap, as points and lines of two. */
function marksOf(tap: SteelTap, floor: SteelFloor | undefined) {
  const points: GroundPoint[] = [];
  const lines: (readonly GroundPoint[])[] = [];
  switch (tap) {
    case 'screws':
      break;
    case 'beams':
      if (floor?.beams !== undefined) points.push(floor.beams.from);
      break;
    case 'ribs':
    case 'rib':
      if (floor?.ribAt !== undefined) points.push(floor.ribAt);
      break;
    case 'lap':
      if (floor?.lapAt !== undefined) points.push(floor.lapAt);
      break;
    case 'drains':
      points.push(...(floor?.drains ?? []));
      break;
    case 'joints':
      lines.push(...(floor?.joints ?? []));
      break;
    case 'ends':
      lines.push(...(floor?.ends ?? []));
      break;
  }
  return { points, lines };
}

/** Where the first tap of a line waits, and the tap the finger just gave, each on its roof. */
interface RunTaps {
  readonly waiting: { readonly roof: string; readonly at: GroundPoint } | null;
  readonly newest: { readonly roof: string; readonly at: GroundPoint } | null;
}

/** The marks of one roof being tapped, raised onto its floor, and how many there are. */
function roofDrawn(
  document: StudioDocument,
  scene: RoofScene,
  shown: SteelTapsShown,
  index: number,
  taps: RunTaps,
) {
  const roof = document.roofs[index];
  if (roof === undefined) return null;
  const up = (at: GroundPoint): ModelPoint => ({ ...at, up: floorUpAt(scene, index, at) });
  const floor = floorOn(document, roof.id);
  const own = marksOf(shown.tap, floor);
  const lines = own.lines.flatMap(([a, b]) =>
    a === undefined || b === undefined ? [] : [[up(a), up(b)] as const],
  );
  const screws = shown.tap === 'screws';
  const marked = own.points.length + own.lines.length + (screws && floor?.lowBars ? 1 : 0);
  const waits = taps.waiting?.roof === roof.id ? up(taps.waiting.at) : null;
  const kind = LINES_OF[shown.tap];
  const given =
    kind === undefined ? null : steelTapLinesOf(scene, roof.corners, index, floor, kind);
  // A line of screws says "You tapped here" where the finger was, not at the middle of the purlin.
  const finger = screws && taps.newest?.roof === roof.id ? up(taps.newest.at) : null;
  const tapped = given?.tapped == null ? null : (finger ?? given.tapped);
  return { points: own.points.map(up), lines, marked, waits, given, tapped };
}

/**
 * The marks of the roofs `shown` names, raised onto each roof's floor, and how many there are.
 * `waiting`: the first tap of a line, on its roof; `newest`: the tap the finger just gave.
 */
export function steelTapsDrawnOf(
  document: StudioDocument,
  scene: RoofScene,
  shown: SteelTapsShown,
  taps: RunTaps,
): { readonly drawn: SteelTapsDrawn; readonly marked: number } {
  const each = document.roofs.flatMap((roof, index) => {
    const one = shown.on.includes(roof.id) ? roofDrawn(document, scene, shown, index, taps) : null;
    return one === null ? [] : [one];
  });
  const drawn: SteelTapsDrawn = {
    points: each.flatMap((one) => one.points),
    lines: each.flatMap((one) => one.lines),
    waits: each.find((one) => one.waits !== null)?.waits ?? null,
    grid: each.flatMap((one) => one.given?.lines ?? []),
    tapped: each.find((one) => one.tapped !== null)?.tapped ?? null,
    apart: each.find((one) => one.given?.apart != null)?.given?.apart ?? null,
    joint: null,
  };
  return { drawn, marked: each.reduce((sum, one) => sum + one.marked, 0) };
}
