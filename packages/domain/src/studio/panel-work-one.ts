import { type GroundPoint, ringBox, savedPoint } from './ground';
import { rowsCheckOf } from './panel-faults';
import { tiltOf } from './panel-lay';
import type { RowDraft } from './panel-layout';
import { lowsOn, turnOn } from './panel-offers-ask';
import { insideRings, liesIn, meetsShape } from './panel-quads';
import { panelSizeOf, type RowLay, rowCorners, rowLayOf } from './panel-rows';
import { SETTLED_NEARER_M } from './panel-settle';
import { type SunSide, sunSidesOn } from './panel-sun-side';
import { walkedBeside } from './panel-way-floor';
import { closesNothing, rowsInPart } from './panel-way-near';
import { winterShadeAmong } from './panel-winter-clear';
import { keepsWinterGap, winterThrowsOf } from './panel-winter-gap';
import { placesInLine } from './panel-work-lines';
import type { Read } from './panel-work-read';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';

/**
 * *Add one panel*: one alone where no two fit, as near the place pressed as it goes. It
 * keeps a layout's own rules: the winter gap to each row, save where a person has the rows closer, and to
 * a thing that needs the sun, and the line of the rows beside it.
 */

/** How far from the place it is looked for, and in which steps, in metres. */
const ROUND_M = 1.2;
const STEP_M = 0.1;

/** The steps round a place, the nearest first. */
const STEPS: readonly GroundPoint[] = (() => {
  const most = Math.round(ROUND_M / STEP_M);
  const line = Array.from({ length: 2 * most + 1 }, (_, i) => (i - most) * STEP_M);
  return line
    .flatMap((east) => line.map((north) => ({ east, north })))
    .sort((a, b) => Math.hypot(a.east, a.north) - Math.hypot(b.east, b.north));
})();

/** A place that closes a way is not tried again this near it, and no more than so many places are walked. */
const ELSEWHERE_M = 0.3;
const WALKS_MOST = 6;
const ADDED = 'added';

interface Way {
  readonly way: PanelRow['way'];
  readonly lay: RowLay;
  /** The ground it would shade a thing from that needs the sun. */
  readonly sunSides: readonly SunSide[];
}

/** The panel with every place it is asked of, and the two ways it may lie. */
function alone(read: Read) {
  const { work, asked, rooms, room, hold } = read;
  const { panel } = work.input;
  const { kind, ask } = asked;
  const flatOn = hold === 'flat_on';
  const lie = ask.lie === 'east_west' ? 'house' : ask.lie;
  const row = {
    ...{ on: room.on, kind: kind.id, form: 'row' as const, hold, across: 1, up: 1, out: [] },
    turnDeg: turnOn(work.input, room, lie, flatOn),
    tilt: { degrees: tiltOf({ flatOn, lie, facts: panel }), setBy: 'system' as const },
    low: { metres: Math.min(...lowsOn(work.input, rooms, ask, hold)), setBy: 'system' as const },
    gap: { metres: panel.gapM, setBy: 'system' as const },
    setBy: 'person' as const,
  };
  const sunSides = sunSidesOn(work, room, lie, flatOn);
  const ways = (['upright', 'sideways'] as const).flatMap((way): Way[] => {
    const size = panelSizeOf(kind.spec, way);
    if (size === null) return [];
    const lay = rowLayOf({ ...row, way }, size, room.ground);
    return [{ way, lay, sunSides: sunSides(row.low.metres + lay.riseM) }];
  });
  return { row, ways };
}

/**
 * What the checker says of a row there, whether the winter shade keeps between it and the rows that stand,
 * and whether it closes off what a person can reach now.
 */
function asksOf({ work, asked, room, rows }: Read, { row, ways }: ReturnType<typeof alone>) {
  const { document, facts, panel, scene, place, year } = work.input;
  const kinds = [...asked.kinds, asked.kind];
  const near = rowsInPart(rows, kinds, ringBox([asked.at], CHECKED_M));
  const check = rowsCheckOf(
    {
      facts,
      panel,
      scene,
      document: { ...document, panels: { ...panelsOf(document), kinds, rows: near } },
    },
    new Set(),
    SETTLED_NEARER_M,
  );
  const beside = (each: Pick<PanelRow, 'hold' | 'low'>) =>
    walkedBeside(each.hold, each.low.metres, panel);
  const walked = room.side === null && beside(row);
  const stand = { input: work.input, roof: room.roof, rows: rows.filter(beside), kinds };
  return {
    ...{ row, ways },
    fits: (draft: RowDraft) => check([{ ...draft, id: ADDED }]).length === 0,
    opens: walked ? closesNothing(stand) : () => true,
    // On a slope the panels lie in one plane.
    winter: winterShadeAmong(
      winterThrowsOf(place, panel, year)(row.turnDeg),
      room.side === null && keepsWinterGap(asked.ask) ? rows : [],
      kinds,
    ),
    lined: { rows: near, kinds, ground: room.ground },
  };
}
type Asks = ReturnType<typeof asksOf>;
/** The rows this near the place may meet a panel put there, or stand beside it. */
const CHECKED_M = 5;

/** A place that closed a way off, and how the panel lay there. */
interface Closed {
  readonly way: PanelRow['way'];
  readonly at: GroundPoint;
}

/** Whether a place is not walked any more: it lies beside one that closed a way off, or enough did. */
const triedNear = (closed: readonly Closed[], way: PanelRow['way'], at: GroundPoint): boolean =>
  closed.length >= WALKS_MOST ||
  closed.some(
    (each) =>
      each.way === way &&
      Math.hypot(each.at.east - at.east, each.at.north - at.north) < ELSEWHERE_M,
  );

/**
 * One panel near the place, or what keeps the one that would fit there off: it stands in a way a person
 * needs; the place is the sun side of a thing that needs the sun; the row in front shades it. `small`:
 * none fits.
 */
export type OneFound =
  | { readonly kind: 'one'; readonly one: RowDraft }
  | { readonly kind: 'sun_side'; readonly side: SunSide }
  | { readonly kind: 'walk' | 'winter' | 'small' };

type Standing = 'stands' | 'sun_side' | 'shade';

/** Asked of a place by the way the panel lies: whether it stands there, or what alone is in its way. */
function standingAsked(read: Read, taken: readonly (readonly GroundPoint[])[], asks: Asks) {
  const { row, fits, winter } = asks;
  const meets = (corners: readonly GroundPoint[]) => (ring: readonly GroundPoint[]) =>
    meetsShape(corners, ring);
  return ({ way, lay, sunSides }: Way, at: GroundPoint): Standing | null => {
    const corners = rowCorners({ at }, lay);
    const free = liesIn(corners, read.room.usable) && !taken.some(meets(corners));
    if (!free || !fits({ ...row, way, at })) return null;
    if (sunSides.some(({ ring }) => meetsShape(corners, ring))) return 'sun_side';
    return winter.meets({ ...row, at }, lay) ? 'shade' : 'stands';
  };
}

export function oneAlone(read: Read, taken: readonly (readonly GroundPoint[])[]): OneFound {
  const { asked } = read;
  const asks = asksOf(read, alone(read));
  const { row, ways, opens, winter, lined } = asks;
  const standing = standingAsked(read, taken, asks);
  const closed: Closed[] = [];
  let kept: SunSide | null = null;
  let shaded: boolean | null = null;
  /** The sun side the place pressed lies on, for a panel that lies this way. */
  const sideOf = ({ sunSides }: Way) =>
    sunSides.find(({ ring }) => insideRings(asked.at, [ring])) ?? null;
  const stands = (each: Way, at: GroundPoint): boolean => {
    const is = triedNear(closed, each.way, at) ? null : standing(each, at);
    if (is === 'sun_side') kept ??= sideOf(each);
    if (is === 'shade') shaded ??= winter.isShaded({ ...row, at }, each.lay);
    return is === 'stands';
  };
  /** The panel there, or in line with the rows beside it; `null` where it closes a way off. */
  const settled = (each: Way, near: GroundPoint): OneFound | null => {
    const lines = placesInLine({ ...row, way: each.way, at: near }, each.lay, lined);
    const inLine = lines.flatMap((line) => line.find((place) => stands(each, place)) ?? []);
    const at = [...inLine, near].find((place) => {
      if (triedNear(closed, each.way, place)) return false;
      const isOpen = opens(rowCorners({ at: place }, each.lay));
      if (!isOpen) closed.push({ way: each.way, at: place });
      return isOpen;
    });
    if (at === undefined) return null;
    // A place kept free of such a panel is no place for it: the one that fits stands beside it.
    const side = sideOf(each);
    return side === null
      ? { kind: 'one', one: { ...row, way: each.way, at } }
      : { kind: 'sun_side', side };
  };
  for (const { east, north } of STEPS) {
    const near = savedPoint({ east: asked.at.east + east, north: asked.at.north + north });
    for (const each of ways) {
      const one = stands(each, near) ? settled(each, near) : null;
      if (one !== null) return one;
    }
  }
  if (closed.length > 0) return { kind: 'walk' };
  if (kept !== null) return { kind: 'sun_side', side: kept };
  return { kind: shaded === true ? 'winter' : 'small' };
}
