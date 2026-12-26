import type { GroundPoint } from './ground';
import {
  LEVEL_GROUND,
  mateOf,
  type PanelSize,
  panelSizeOf,
  type RowGround,
  rowLayOf,
} from './panel-rows';
import { rowsWithout } from './panel-rows-cut';
import { rowsSettled, type Settling } from './panel-settle';
import type { PanelFacts, PanelPlaces, PanelRow } from './panels';

/**
 * A layout offered, as plain values the page holds: every panel that fits, the order
 * they come in, what the first so many make together, and what was found on each roof. The kernel
 * works it out (`panelLayoutOf`); the page reads it for any number of panels without asking again.
 */

/** How a flat roof's rows lie; a side of a sloped roof has no choice. */
export const PANEL_LIES = ['house', 'east_west', 'sun', 'block'] as const;
export type PanelLie = (typeof PANEL_LIES)[number];

/** The holds this studio knows, as a design stores them. */
export const PANEL_HOLDS = ['blocks', 'bolted', 'walk_under', 'weights', 'flat_on'] as const;
export type KnownHold = (typeof PANEL_HOLDS)[number];
/** Whether this studio knows a hold; a later release may have written another. */
export const isKnownHold = (hold: string): hold is KnownHold =>
  (PANEL_HOLDS as readonly string[]).includes(hold);

/** Why a roof holds no panel at all. */
export type RoofTakesNone =
  /** Its material holds none: glass, polycarbonate, thatch. */
  | 'material'
  /** No flat place: a dome. */
  | 'shape'
  /** No wall stops a fall from it: a stair room's top, until a person puts panels there. */
  | 'no_wall'
  /** No hold lies on it (a sloped roof garden): an engineer draws its frame. */
  | 'engineer';

/** Why no row of panels fits on a roof that could hold them. */
export interface RoofTight {
  /**
   * The edge gap leaves no place for a row; the things on it leave none; the areas a person keeps free do;
   * the roof is too small or too narrow for one, whatever stands on it; or every place is too shady, and a
   * person may still use those.
   */
  readonly why: 'edge' | 'things' | 'free' | 'small' | 'shade';
  readonly gapM: number;
  /** The widest place the edge gap leaves, its short side and its long one; the panel's two sides. */
  readonly leftM: number;
  readonly leftLongM: number;
  readonly needM: number;
  readonly longM: number;
}

/** One side of a sloped roof. */
export interface RoofOfferSide {
  readonly side: number;
  /** A point inside it, which names it in a design. */
  readonly at: GroundPoint;
  readonly slopeDeg: number;
  readonly facingDeg: number;
  /** What its direction and slope make of the best plane's year, 0 to 1. */
  readonly share: number;
  readonly fits: number;
  readonly off: boolean;
}

/** What the layout of one roof found on it. */
export interface RoofOffer {
  readonly on: string;
  readonly none: RoofTakesNone | null;
  readonly hold: KnownHold | null;
  /** A flat roof's is empty. */
  readonly sides: readonly RoofOfferSide[];
  readonly tight: RoofTight | null;
  /** No stairs, no hatch, and no place a person showed: nobody knows where people come up. */
  readonly noWayUp: boolean;
  /** An edge with nothing that stops a fall. */
  readonly openEdge: boolean;
  /** A wall at the edge that stands by the studio's own first guess: nobody confirmed it. */
  readonly wallUnchecked: boolean;
  /** Panels that could not be reached even after the way was opened. */
  readonly shut: number;
}

/** A piece of ground, its holes left out of it. */
export interface GroundShape {
  readonly outer: readonly GroundPoint[];
  readonly holes: readonly (readonly GroundPoint[])[];
}

/** A piece of the floor people walk, cut into triangles: each corner by its place in its rings, in order. */
export interface FloorShape extends GroundShape {
  readonly triangles: readonly number[];
}

/** The way on one flat roof, from where people come up. */
export interface RoofWay {
  readonly on: string;
  readonly noWayUp: boolean;
  /** The floor a person gets to. */
  readonly floor: readonly FloorShape[];
  /** The panels nobody can reach: each by its row and its place there. */
  readonly shut: PanelPlaces;
  /** The things nobody can reach, by id. */
  readonly shutThings: readonly string[];
  /** The rows moved apart until a person reaches everything; `null` where the roof has no room for it. */
  readonly apart: readonly PanelRow[] | null;
  /** The fewest panels whose going opens the way; none where nothing is shut, or none would open it. */
  readonly takes: PanelPlaces;
}

/** A row before it has a name. */
export type RowDraft = Omit<PanelRow, 'id'>;

export interface PanelLayout {
  readonly rows: readonly RowDraft[];
  /** The surface each row stands on, by its place in `rows`. */
  readonly grounds: readonly RowGround[];
  /** Every panel, the first to be placed first: its row's place in `rows`, and its place in the row. */
  readonly order: readonly PickedPanel[];
  /** What the first 0, 1, 2… panels make together, each as a share of one in full sun on the best plane. */
  readonly worthAfter: readonly number[];
  /** The least sun one of its panels gets, its tilt left out, 0 to 1; 1 with no panel. */
  readonly leastSun: number;
  readonly roofs: readonly RoofOffer[];
  /** The rows it was laid round. */
  readonly stays?: readonly Settling[];
  /** How many of the first panels stand already, on rows that stay whole. */
  readonly kept?: number;
}

/** One panel of a layout: its row's place in the list, and its place in the row. */
export interface PickedPanel {
  readonly row: number;
  readonly cell: number;
}

/** A frame that gives up a panel keeps two, and is one of the last so many. */
const GIVES_FROM = 3;
const FRAMES_BACK = 20;

/** The row of a place in the order, as far as its form. */
type RowForm = { readonly form: PanelRow['form'] } | undefined;

/**
 * The frame that gives a panel up where the first `count` would leave one panel alone on a frame of
 * its own, as the place of that panel in the order; `null` where none does. Nobody builds a frame for
 * one panel: the last frame starts with two, and the nearest before it that can spare one has its last
 * back with the next. Half a tent is no panel to spare.
 */
export function givenAt(
  order: readonly PickedPanel[],
  count: number,
  formOf: (row: number) => RowForm,
): number | null {
  const [last, next] = [order[count - 1], order[count]];
  if (last === undefined || next?.row !== last.row || order[count - 2]?.row === last.row)
    return null;
  let end = count - 2;
  for (let frames = 0; frames < FRAMES_BACK && end >= 0; frames++) {
    const row = order[end]?.row;
    let start = end;
    while (start > 0 && order[start - 1]?.row === row) start -= 1;
    if (end - start + 1 >= GIVES_FROM && row !== undefined && formOf(row)?.form !== 'tent') {
      return end;
    }
    end = start - 1;
  }
  return null;
}

/**
 * The number of panels nearest to `count` that splits no tent: its two sides stand and go together, so a
 * card never says a number its yes does not place.
 */
export function pairedCount(
  { order, rows }: Pick<PanelLayout, 'order' | 'rows'>,
  count: number,
  up: boolean,
): number {
  const [last, next] = [order[count - 1], order[count]];
  const row = last === undefined ? undefined : rows[last.row];
  if (last === undefined || row === undefined || next?.row !== last.row) return count;
  if (mateOf(row, last.cell) !== next.cell) return count;
  return up || count === 1 ? count + 1 : count - 1;
}

/** The first `count` panels of an order, never one alone on a frame where a frame can spare one. */
export function firstPanels(
  { order, rows, kept = 0 }: Pick<PanelLayout, 'order' | 'rows' | 'kept'>,
  count: number,
): readonly PickedPanel[] {
  // The first `kept` stay where they are: none of them is given up.
  const given = givenAt(order, count, (row) => rows[row]);
  return given === null || given < kept
    ? order.slice(0, count)
    : order.slice(0, count + 1).filter((_, i) => i !== given);
}

const NO_SIZE: PanelSize = { alongM: 1, upM: 1 };

/** The first `count` panels of a layout as the rows a design saves: a table half taken is cut to fit. */
export function rowsOffered(
  layout: PanelLayout,
  count: number,
  spec: Pick<PanelFacts, 'lengthMm' | 'widthMm'>,
): readonly RowDraft[] {
  const picked = new Set(firstPanels(layout, count));
  const later = new Map<number, Set<number>>();
  for (const panel of layout.order) {
    if (!picked.has(panel))
      later.set(panel.row, (later.get(panel.row) ?? new Set()).add(panel.cell));
  }
  const first = new Set([...picked].map(({ row }) => row));
  const laidOn = (row: RowDraft, i: number) => {
    const ground = layout.grounds[i] ?? LEVEL_GROUND;
    return { row, ground, lay: rowLayOf(row, panelSizeOf(spec, row.way) ?? NO_SIZE, ground) };
  };
  // Those it was laid round come with their own size: one of them in `rows` may be of another panel.
  const { kept = 0, order, stays = [] } = layout;
  const own = kept === 0 ? 0 : (order[kept - 1] as PickedPanel).row + 1;
  const standing: Settling[] = layout.rows.flatMap((row, i) =>
    i >= own && first.has(i) && !later.has(i) ? [laidOn(row, i)] : [],
  );
  return layout.rows.flatMap((row, i) => {
    if (!first.has(i)) return [];
    const taken = later.get(i);
    if (taken === undefined) return [row];
    const left = rowsWithout(row, laidOn(row, i).lay, taken, 1).map((each) => laidOn(each, i));
    // What is left has a place of its own, clear of the rows beside it.
    const settled = rowsSettled(left, [...stays, ...standing]);
    standing.push(...settled);
    return settled.map((each) => each.row);
  });
}

/** The roofs the first `count` panels stand on. */
export function roofsOffered(layout: PanelLayout, count: number): ReadonlySet<string> {
  return new Set(layout.order.slice(0, count).flatMap(({ row }) => layout.rows[row]?.on ?? []));
}
