import { MM_PER_M } from '../format/measurement';
import type { BuildAsk } from './drawing-boxes';
import { sheetRoofs } from './drawing-buildings';
import { PART_ROOM, WHOLE } from './drawing-part-key';
import type { Room } from './drawing-pen';
import { planExtent } from './drawing-plan';
import { type Across, acrossOf, type Extent, extentOf, scaleFor } from './drawing-view';
import type { GroundPoint } from './ground';
import { buildingsOf } from './roof-buildings';
import { pointInside } from './roof-shape';
import { distanceToRing } from './site-grid';

/** The sheets of the earthing drawing: which roofs, pits, boxes and LAs stand on each, and what it shows. */

/** For the list of the pits and the pit cut open, on the first sheet. */
export const LISTS_W = 100;
const PAD = 8;
/** The bar of the scale and the arrow stand at the right of the plan. */
const RIGHT_W = 30;
/** Smaller than this no joint can be read: the first sheet shows the wires, and each part has a sheet. */
const PART_SCALE = 400;

export const windowOf = (first: boolean): Room =>
  first ? { ...WHOLE, x: WHOLE.x + LISTS_W, w: WHOLE.w - LISTS_W } : WHOLE;
export const planRoom = (first: boolean): Room => {
  const { x, y, w, h } = windowOf(first);
  return { x: x + PAD, y: y + PAD, w: w - PAD * 2 - RIGHT_W, h: h - PAD * 2 };
};

/** Some roofs that a sheet shows, with the pits, the boxes and the LAs that are its own. */
export interface EarthGroup {
  readonly roofs: readonly number[];
  readonly extent: Extent;
  /** Its left lower corner: the places of the pits are measured from there. */
  readonly corner: Across;
  readonly own: readonly Across[];
}

/** One sheet of the drawing; `first`: it carries the lists of the pits and the pit cut open. */
export type EarthSheet = { readonly group: EarthGroup } & (
  | { readonly first: boolean; readonly shows: 'whole' | 'parts' }
  /** One part, where the sheet before shows only the wires and the pits. */
  | { readonly first: false; readonly shows: Extent }
);

const cornersOf = ({ right, up }: Extent): readonly [Across, Across] => [
  { right: right[0], up: up[0] },
  { right: right[1], up: up[1] },
];

/** How far a place lies out of an extent; 0 in it. */
const outOf = ({ right, up }: Extent, at: Across): number =>
  Math.hypot(
    Math.max(right[0] - at.right, 0, at.right - right[1]),
    Math.max(up[0] - at.up, 0, at.up - up[1]),
  );

/** A pit is dug this near its roof, and a box hangs nearer. */
const AT_ROOF_M = 1.5;

/**
 * The roofs of each sheet: those with panels, and a building without them where a box, a pit or an LA stands, on the
 * sheet it is nearest to. So each pit, box and LA is on a sheet, however far out it stands.
 */
function groupsOf(
  { plan, upDeg }: Pick<BuildAsk, 'plan' | 'upDeg'>,
  marks: readonly GroundPoint[],
): readonly EarthGroup[] {
  const { document } = plan;
  const across = acrossOf(upDeg);
  const stands = (i: number) => {
    const corners = document.roofs[i]?.corners ?? [];
    return marks.some((at) => pointInside(at, corners) || distanceToRing(at, corners) < AT_ROOF_M);
  };
  const paneled = sheetRoofs(plan, upDeg, planRoom(false)).filter((roofs) => roofs.length > 0);
  const base = paneled.length > 0 ? paneled : [document.roofs.map((_, i) => i)];
  const reach = base.map((roofs) => planExtent(document, roofs, upDeg));
  const nearest = (at: Across): number => {
    const far = reach.map((extent) => outOf(extent, at));
    return Math.max(0, far.indexOf(Math.min(...far)));
  };
  const added = buildingsOf(document).flatMap(({ members }) => {
    if (members.some((i) => base.some((roofs) => roofs.includes(i))) || !members.some(stands))
      return [];
    const { right, up } = planExtent(document, members, upDeg);
    const middle = { right: (right[0] + right[1]) / 2, up: (up[0] + up[1]) / 2 };
    return [{ to: nearest(middle), members }];
  });
  const places = marks.map(across).map((at) => ({ to: nearest(at), at }));
  return base.map((roofs, i) => {
    const all = [...roofs, ...added.flatMap(({ to, members }) => (to === i ? members : []))];
    const own = places.flatMap(({ to, at }) => (to === i ? [at] : []));
    const built = all.length === 0 ? extentOf(own) : planExtent(document, all, upDeg);
    const [corner] = cornersOf(built);
    return { roofs: all, extent: extentOf([...cornersOf(built), ...own]), corner, own };
  });
}

/** The parts of a reach that a sheet each can show large enough to read. */
function partsOf({ right, up }: Extent): readonly Extent[] {
  const pieces = ([from, to]: Extent['up'], mm: number) => {
    const many = Math.ceil((to - from) / ((mm * PART_SCALE) / MM_PER_M));
    const long = (to - from) / many;
    return Array.from(
      { length: many },
      (_, i) => [from + long * i, from + long * (i + 1)] as const,
    );
  };
  const across = pieces(right, PART_ROOM.w);
  return pieces(up, PART_ROOM.h)
    .reverse()
    .flatMap((high) => across.map((wide): Extent => ({ right: wide, up: high })));
}

/** The sheets of some roofs: one, or one with their wires and one for each part with a table, a pit, a box or an LA. */
function sheetsOf(
  { plan, upDeg }: Pick<BuildAsk, 'plan' | 'upDeg'>,
  group: EarthGroup,
  first: boolean,
): readonly EarthSheet[] {
  const { roofs, extent, own } = group;
  const whole = [{ group, first, shows: 'whole' }] as const;
  if (scaleFor(extent, planRoom(first)) <= PART_SCALE) return whole;
  const across = acrossOf(upDeg);
  const tables = plan.tables
    .filter(({ roof }) => roofs.includes(roof))
    .map(({ ring }) => extentOf(ring.map(across)));
  const shown = (part: Extent) =>
    tables.some(({ right, up }) => meet(right, part.right) && meet(up, part.up)) ||
    own.some((at) => outOf(part, at) === 0);
  const parts = partsOf(extent).filter(shown);
  if (parts.length < 2) return whole;
  return [
    { group, first, shows: 'parts' },
    ...parts.map((shows) => ({ group, first: false, shows }) as const),
  ];
}

const meet = (a: Extent['up'], b: Extent['up']): boolean => a[0] < b[1] && b[0] < a[1];

/** Every sheet of the drawing; `marks`: where the pits, the boxes and the LAs stand. */
export const earthSheets = (
  ask: Pick<BuildAsk, 'plan' | 'upDeg'>,
  marks: readonly GroundPoint[],
): readonly EarthSheet[] =>
  groupsOf(ask, marks).flatMap((group, i) => sheetsOf(ask, group, i === 0));
