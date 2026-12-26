import {
  type MarkAsk,
  marksGrouped,
  marksPlacedOf,
  type ScreenBox,
  type ScreenPoint,
} from '@raylinea/domain';
import { lengthPx, type Seen, type SizeScreenOf, seenByTable, seenOf } from './steel-marks-seen';
import type {
  SteelSizeKind,
  SteelSizeMark,
  SteelSizeSaid,
  SteelSizesView,
} from './steel-sizes-view';

/**
 * Which sizes stand on the screen now, and where: from far one mark a row; once a
 * row's bays stand wide enough on the screen, each of its sizes; very close to a leg, the names at its
 * joint. The picked part's own always stand. Equal sizes of a row join and count the whole row, so a
 * phone and a laptop say the same. They are laid by the studio's one placing rule (`marks-placed.ts`).
 */

export type { SizeScreenOf } from './steel-marks-seen';

export interface SizesScreen {
  readonly w: number;
  readonly h: number;
  /** How wide the lens draws a metre one metre straight ahead, px. */
  readonly focalPx: number;
  /** The buttons and bars over the map: no mark stands under one. */
  readonly keep: readonly ScreenBox[];
  readonly phone: boolean;
  /** A mark's height as the page draws it, where it draws marks larger (field mode, `E16`). */
  readonly markH?: number;
}

/** A size as it stands on the screen. */
export interface SizeLaid {
  readonly mark: SteelSizeMark;
  readonly text: string;
  readonly box: ScreenBox;
  readonly a: ScreenPoint;
  readonly b: ScreenPoint | null;
  /** Its point, and how far along its line that point is, so the mark follows the steel as the view moves. */
  readonly from: ScreenPoint;
  readonly along: number;
  /** It stands beside its point, with a thin line to it. */
  readonly far: boolean;
  readonly tone: 'picked' | 'look' | null;
}

/** At most this many marks: 9 on a phone, 18 on a laptop. */
export const STEEL_MARKS_MOST = { phone: 9, laptop: 18 } as const;
/** A row opens into its sizes once its widest bay stands this wide on the screen. */
const OPEN_PX = 64;
/** A leg this long on the screen names the parts at its joint. */
const JOINT_PX = 200;
/** Who stands first: what a person must look at, then free height and spacing, tilt, legs and rails, weights, names. */
const PRIO: Readonly<Record<SteelSizeKind, number>> = {
  row: 2,
  span: 2,
  free: 2,
  end: 2.5,
  tilt: 3,
  leg: 4,
  rail: 4,
  weight: 5,
  name: 6,
};
const LOOK_PRIO = 1;
/** The widest a table can stand on the screen and still say only its row: neither open nor a joint. */
const SHUT_PX = Math.min(OPEN_PX, JOINT_PX);
/** A row's one mark from far stands this near its row, px, or is hidden: it never reads as another row's. */
const ROW_REACH_PX = 30;

/** The widest gap from a point to the nearest other point of its list; 0 with fewer than two. */
function widestGap(points: readonly ScreenPoint[]): number {
  let widest = 0;
  for (const p of points) {
    let nearest = Number.POSITIVE_INFINITY;
    for (const q of points)
      if (q !== p) nearest = Math.min(nearest, Math.hypot(q.x - p.x, q.y - p.y));
    if (Number.isFinite(nearest)) widest = Math.max(widest, nearest);
  }
  return widest;
}

/** How far apart each table has its feet on the screen, as its weights stand: a table on its roof's width. */
function feetApartOf(seen: readonly Seen[]): Map<number, number> {
  const feet = new Map<number, ScreenPoint[]>();
  for (const { mark, a } of seen)
    if (mark.kind === 'weight') feet.set(mark.table, [...(feet.get(mark.table) ?? []), a]);
  return new Map([...feet].map(([table, points]) => [table, widestGap(points)]));
}

/**
 * How wide each table stands on the screen: its widest bay, else its longest leg or rail; a table lying on its
 * roof with neither, how far apart its feet stand.
 */
function widthsOf(seen: readonly Seen[]): ReadonlyMap<number, number> {
  const bays = new Map<number, number>();
  const legs = new Map<number, number>();
  for (const one of seen) {
    const long = one.mark.kind === 'leg' || one.mark.kind === 'rail';
    const into = one.mark.kind === 'span' ? bays : long ? legs : null;
    into?.set(one.mark.table, Math.max(into.get(one.mark.table) ?? 0, lengthPx(one)));
  }
  return new Map([...feetApartOf(seen), ...legs, ...bays]);
}

/** The leg whose joint names its parts: long on the screen, and the nearest to its middle. */
function jointOf(seen: readonly Seen[], screen: SizesScreen): Seen | null {
  let best: { readonly one: Seen; readonly off: number } | null = null;
  for (const one of seen) {
    if (one.mark.leg === undefined || one.b === null || lengthPx(one) < JOINT_PX) continue;
    const off = Math.hypot((one.a.x + one.b.x - screen.w) / 2, (one.a.y + one.b.y - screen.h) / 2);
    if (best === null || off < best.off) best = { one, off };
  }
  return best?.one ?? null;
}

/** The sizes that stand now, before they are laid. */
function standingOf(view: SteelSizesView, screenOf: SizeScreenOf, screen: SizesScreen): Seen[] {
  const picked = new Set(view.picked);
  if (!view.on) return seenOf(view.marks, screenOf, screen);
  const seen = seenByTable(view.marks, screenOf, screen, SHUT_PX);
  const shown = new Set(seen.map((one) => one.mark.id));
  // A picked part's own stand whatever its table: its sizes are read one by one.
  const lone = view.marks.filter((mark) => picked.has(mark.id) && !shown.has(mark.id));
  seen.push(...seenOf(lone, screenOf, screen));
  const own = seen.filter((one) => picked.has(one.mark.id));
  const joint = jointOf(seen, screen);
  if (joint !== null && joint.mark.leg !== undefined) {
    const names = seenOf(view.jointOf(joint.mark.leg), screenOf, screen);
    const { group: _row, ...alone } = joint.mark;
    return [...own, { ...joint, mark: alone }, ...names].filter(
      (one, i, all) => all.findIndex((other) => other.mark.id === one.mark.id) === i,
    );
  }
  const wide = widthsOf(seen);
  return seen.filter(({ mark }) => {
    if (picked.has(mark.id)) return true;
    const open = (wide.get(mark.table) ?? 0) >= OPEN_PX;
    return mark.kind === 'row' ? !open : open;
  });
}

const prioOf = (mark: SteelSizeMark, picked: boolean): number => {
  if (picked) return 0;
  if (mark.look === true) return LOOK_PRIO;
  const { said } = mark;
  // From far, the rows with more legs, or more rails, first.
  if (said.kind === 'row') return PRIO.row + 1 / (2 + said.legs);
  return said.kind === 'rails' ? PRIO.row + 1 / (2 + said.rails) : PRIO[mark.kind];
};

/**
 * Each row's first mark, by its own order, stands before any row's second: so every row seen has a
 * mark, its one from far or its first size near, before one row fills the screen with all of its own.
 */
function rowsFirst(asks: readonly MarkAsk[], tableOf: (id: string) => number | undefined) {
  const first = new Map<number, MarkAsk>();
  for (const ask of asks) {
    const table = tableOf(ask.id);
    const was = table === undefined ? undefined : first.get(table);
    if (table === undefined || ask.prio <= LOOK_PRIO) continue;
    const before =
      was === undefined ||
      ask.prio < was.prio ||
      (ask.prio === was.prio && (ask.near ?? 0) < (was.near ?? 0));
    if (before) first.set(table, ask);
  }
  const leads = new Set(first.values());
  // Between the marks a person must look at and every other size, in each row's own order.
  return asks.map((ask) =>
    leads.has(ask) ? { ...ask, prio: LOOK_PRIO + ask.prio / (PRIO.name + 1) } : ask,
  );
}

/**
 * The sizes laid on the screen. `say` writes a size, joined over `count` equal ones; `widthOf` measures
 * a mark's text as the page draws it.
 */
export function steelSizesLaid(
  view: SteelSizesView,
  screenOf: SizeScreenOf,
  screen: SizesScreen,
  say: (said: SteelSizeSaid, count: number) => string,
  widthOf: (text: string) => number,
): SizeLaid[] {
  const picked = new Set(view.picked);
  const standing = standingOf(view, screenOf, screen);
  const byId = new Map(standing.map((one) => [one.mark.id, one]));
  const asks = standing.map(
    ({ mark, a, b }): MarkAsk => ({
      id: mark.id,
      text: say(mark.said, 1),
      a,
      ...(b === null ? {} : { b }),
      prio: prioOf(mark, picked.has(mark.id)),
      near: a.far,
      ...(mark.kind === 'row' && { reach: ROW_REACH_PX }),
      ...(picked.has(mark.id) && { always: true, on: false }),
      ...(mark.group !== undefined && { group: mark.group }),
    }),
  );
  const groups = new Set(asks.flatMap((ask) => (ask.group === undefined ? [] : [ask.group])));
  // The picked part stands alone: its row's joined mark counts the others ("0.55 m × 3").
  const all = [...groups].flatMap((group) =>
    (view.groups.get(group) ?? [])
      .filter((mark) => !picked.has(mark.id))
      .map(
        (mark): MarkAsk => ({
          id: mark.id,
          text: say(mark.said, 1),
          a: asks[0]?.a ?? { x: 0, y: 0 },
          prio: 0,
          group,
        }),
      ),
  );
  const grouped = rowsFirst(marksGrouped(asks, all), (id) => byId.get(id)?.mark.table);
  const joined = grouped.map((ask) => {
    const mark = byId.get(ask.id)?.mark;
    const text = mark === undefined ? ask.text : say(mark.said, ask.count ?? 1);
    return {
      ...ask,
      text,
      w: widthOf(text),
      ...(screen.markH !== undefined && { h: screen.markH }),
    };
  });
  const most = screen.phone ? STEEL_MARKS_MOST.phone : STEEL_MARKS_MOST.laptop;
  const { out } = marksPlacedOf(joined, { w: screen.w, h: screen.h, keep: screen.keep, most });
  return out.flatMap((placed): SizeLaid[] => {
    const one = byId.get(placed.id);
    if (one === undefined) return [];
    const { a, b } = one;
    const run = b === null ? null : { x: b.x - a.x, y: b.y - a.y };
    const long = run === null ? 0 : run.x * run.x + run.y * run.y;
    const along =
      run === null || long === 0
        ? 0
        : Math.max(
            0,
            Math.min(1, ((placed.from.x - a.x) * run.x + (placed.from.y - a.y) * run.y) / long),
          );
    const tone = picked.has(placed.id) ? 'picked' : one.mark.look === true ? 'look' : null;
    return [
      {
        mark: one.mark,
        text: placed.text,
        box: placed.box,
        a,
        b,
        from: placed.from,
        along,
        far: placed.far,
        tone,
      },
    ];
  });
}
