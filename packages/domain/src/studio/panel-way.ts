import type { Roof } from './document';
import type { Quad } from './panel-quads';
import type { RoomInput } from './panel-room-blocks';
import { waysOnto } from './panel-way-edges';
import { besidePanel, besideServed, floorFor, servedOn, startsOf } from './panel-way-floor';
import { panelOn, panelsOnWay, type WayGrid, walkedFrom, widestOf } from './panel-way-grid';

/**
 * Can a person walk to every panel? One joined way leads from where people come up —
 * the stairs, a roof hatch, the place a person set — between the rows to each panel, and to each tank
 * and AC unit. An edge with no wall that stops a fall is never a way.
 *
 * Whether a panel or a thing is reached, and the floor drawn for it, are read on one walk: a person's own
 * width (`personM`). What a layout keeps free is wider: a way people set.
 */

export interface WayAsk extends RoomInput {
  readonly roof: number;
  /** The panels on the roof a person walks beside, from above. */
  readonly panels: readonly Quad[];
  /** The places in `panels` that no way may take: a row a person locked. */
  readonly stays?: ReadonlySet<number>;
  /** The way a new layout opens to each thing people serve, where there is room for one so wide. */
  readonly thingWayM?: number;
}

export interface WayRead {
  /** Nothing says how people come up: the widest open floor was read in its place. */
  readonly noWayUp: boolean;
  /** The panels nobody can reach, by their place in `panels`. */
  readonly shut: readonly number[];
  /** The things nobody can reach, by id. */
  readonly shutThings: readonly string[];
  /** The squares a person gets to, for the picture of the way. */
  readonly walked: { readonly grid: WayGrid; readonly seen: Uint8Array };
}

/** One walk of the roof, by a person or as wide as a way is kept, the panels out so far left out. */
interface Walk {
  readonly grid: WayGrid;
  readonly starts: readonly number[];
  readonly stands: (panel: number) => boolean;
  readonly stays: (panel: number) => boolean;
  readonly gone: Set<number>;
}

type Goals = readonly (readonly number[])[];

/** The goals a person does not get to. */
const shutOf = (goals: Goals, seen: Uint8Array): readonly number[] =>
  goals.flatMap((goal, i) => (goal.some((square) => seen[square] === 1) ? [] : [i]));

/** The way opened to each thing that has none, where panels are all that closes it; the floor walked then. */
function openedToThings(walk: Walk, things: Goals, triesMost: number): Uint8Array {
  const { grid, starts, stands, stays, gone } = walk;
  let seen = walkedFrom(grid, starts, stands);
  if (triesMost === 0) return seen;
  for (const goal of things) {
    if (goal.some((square) => seen[square] === 1)) continue;
    const way = panelsOnWay(grid, seen, new Set(goal), stands, stays);
    if (way === null) continue;
    for (const panel of way) gone.add(panel);
    seen = walkedFrom(grid, starts, stands);
  }
  return seen;
}

/** The fewest panels out that open a way to every panel it can; the floor walked then. */
function openedToPanels(walk: Walk, panels: Goals, triesMost: number, from: Uint8Array) {
  const { grid, starts, stands, stays, gone } = walk;
  let seen = from;
  // One closed panel after another. Where no way opens to one — it lies behind rows that stay — the rest
  // are looked for together, the cheapest first, so it hides no other.
  let together = false;
  for (let tries = 0; tries < triesMost; ) {
    const shut = shutOf(panels, seen).filter(stands);
    if (shut.length === 0) break;
    const squares = (together ? shut : shut.slice(0, 1)).flatMap((goal) => panels[goal] ?? []);
    const way = panelsOnWay(grid, seen, new Set(squares), stands, stays);
    if (way === null || way.length === 0) {
      if (together) break;
      together = true;
      continue;
    }
    tries += 1;
    for (const panel of way) gone.add(panel);
    seen = walkedFrom(grid, starts, stands);
  }
  return seen;
}

/**
 * The way on one flat roof, the panels in it taken out where `triesMost` is over 0: the fewest that
 * open it, one closed place after another. What is still shut then is said, never hidden.
 */
export function panelWayOf(ask: WayAsk, triesMost: number): WayRead & { readonly taken: number[] } {
  const { personM } = ask.panel;
  const places = waysOnto(ask, ask.roof);
  const served = servedOn(ask, ask.document.roofs[ask.roof] as Roof);
  const gone = new Set<number>();
  const walkOf = (wideM: number) => {
    const floor = floorFor(ask, ask.roof, wideM);
    ask.panels.forEach((quad, i) => {
      panelOn(floor.grid, i, quad, floor.halfM);
    });
    const stands = (panel: number) => !gone.has(panel);
    const asked = startsOf(floor, places);
    const starts = asked.length > 0 ? asked : widestOf(floor.grid, stands);
    const stays = (panel: number) => ask.stays?.has(panel) === true;
    const things = served.map((object) => besideServed(floor, object, wideM));
    return { floor, things, walk: { grid: floor.grid, starts, stands, stays, gone } };
  };
  if (ask.thingWayM !== undefined && served.length > 0) {
    const { walk, things } = walkOf(ask.thingWayM);
    openedToThings(walk, things, triesMost);
  }
  const { floor, walk, things } = walkOf(personM);
  const panels = ask.panels.map((quad) => besidePanel(floor, quad));
  const seen = openedToPanels(walk, panels, triesMost, openedToThings(walk, things, triesMost));
  return {
    noWayUp: places.length === 0,
    shut: shutOf(panels, seen).filter((i) => !gone.has(i)),
    shutThings: shutOf(things, seen).map((i) => (served[i] as (typeof served)[number]).id),
    walked: { grid: floor.grid, seen },
    taken: [...gone],
  };
}
