import type { StudioDocument } from './document';
import type { PanelSize } from './panel-rows';
import {
  type PartId,
  STEEL_PURLINS_MAX,
  STEEL_UP_M,
  type SteelFrame,
  type SteelHand,
  type SteelHold,
  type SteelPurlinCount,
} from './steel';
import { toMm } from './steel-edit';
import { idsFrom } from './steel-edit-lines';
import { type RowsTo, steelFramesChanged, steelHandsChanged } from './steel-edit-rows';
import { inPanelLine, type PanelReach } from './steel-panel-line';

/**
 * A row's purlins by hand: how many under each panel, for every frame
 * or for these rows, and the places a hand writes them down at, each with an id it keeps, so a join on
 * a purlin and a purlin pulled by hand stay on it.
 */

/**
 * Where the purlins under one tier of panels stand, metres up the table from its low edge: under a bolted upright panel's own holes, else between the frame's clamp shares, `n` of them.
 * The maker lays a row nobody changed by the same rule.
 */
export function purlinsUnderTier(
  frame: Pick<SteelFrame, 'hold' | 'clampShare'>,
  size: PanelSize,
  holesM: number | null,
  low: number,
  n: number,
): number[] {
  const { upM, alongM } = size;
  if (frame.hold === 'bolts' && holesM !== null && alongM <= upM && holesM < upM)
    return [low + (upM - holesM) / 2, low + (upM + holesM) / 2];
  const share = frame.clampShare.share;
  return Array.from({ length: n }, (_, i) => low + upM * (share + ((1 - 2 * share) * i) / (n - 1)));
}

/** Half a clamp and half its purlin, so both lie whole under the panel at its edge. */
const CLAMP_IN_M = 0.025;

/** Two purlins never stand nearer than this: nearer, they would be one bar to pick and to move. */
export const PURLINS_APART_LEAST_M = 0.01;

/**
 * How far purlin `index` of these places, lowest first, may go: from the lowest panel edge of its table to
 * the highest, the last place a clamp still holds, and never past its neighbour: the one a person took
 * hold of stays the same one. One that stands past an end already keeps its place, and goes only back.
 */
export function purlinReachOf(
  lines: readonly PanelReach[],
  places: readonly number[],
  index: number,
): PanelReach {
  const at = places[index] ?? 0;
  const [below, above] = [places[index - 1], places[index + 1]];
  const from = Math.min(...lines.map((line) => line.from + CLAMP_IN_M));
  const to = Math.max(...lines.map((line) => line.to - CLAMP_IN_M));
  return {
    from: Math.min(at, below === undefined ? from : Math.max(from, below + PURLINS_APART_LEAST_M)),
    to: Math.max(at, above === undefined ? to : Math.min(to, above - PURLINS_APART_LEAST_M)),
  };
}

/** Where purlin `index` comes to stand, asked to go to `toM`: as near as it may (`purlinReachOf`). */
export function purlinLandsAt(
  lines: readonly PanelReach[],
  places: readonly number[],
  index: number,
  toM: number,
): number {
  const reach = purlinReachOf(lines, places, index);
  return toMm(Math.min(reach.to, Math.max(reach.from, toM)));
}

/** The middle of the widest stretch of a line of panels with no purlin under it. */
function widestIn(line: PanelReach, places: readonly number[]): number {
  const stops = [
    line.from,
    ...places.filter((at) => inPanelLine(line, at)).sort((p, q) => p - q),
    line.to,
  ];
  let [from, to] = [line.from, line.from];
  stops.forEach((stop, i) => {
    const before = stops[i - 1] ?? stop;
    if (stop - before > to - from) [from, to] = [before, stop];
  });
  return (from + to) / 2;
}

/**
 * Where *Add one* puts a purlin beside the one at `at`, under the same line of panels: halfway to the
 * next one up, or for the top one halfway to the one below it; with no room there, in the widest stretch
 * of the line. The only one there gets its mate at the same distance from the line's other edge.
 */
export function purlinBesideOf(
  lines: readonly PanelReach[],
  places: readonly number[],
  at: number,
): number {
  const off = ({ from, to }: PanelReach) => Math.max(0, from - at, at - to);
  const line = [...lines].sort((p, q) => off(p) - off(q))[0];
  if (line === undefined) return at;
  const own = places.filter((place) => place !== at && inPanelLine(line, place));
  const here = Math.min(line.to, Math.max(line.from, at));
  const up = own.filter((place) => place > here);
  if (own.length > 0) {
    const next = up.length > 0 ? Math.min(...up) : Math.max(...own);
    const half = (here + next) / 2;
    return Math.abs(half - here) < PURLINS_APART_LEAST_M ? widestIn(line, places) : half;
  }
  const middle = (line.from + line.to) / 2;
  // One that holds nothing is no mate, and one in the middle is its own mirror.
  if (here !== at) return middle;
  const mirror = line.from + line.to - at;
  return Math.abs(mirror - at) < (line.to - line.from) / 4 ? (at + line.to) / 2 : mirror;
}

/**
 * The hand with its purlins written down at `places`, each with an id it keeps; `null` past the ids, or
 * past what a saved hand holds.
 */
export function handWithPurlins(hand: SteelHand, places: readonly number[]): SteelHand | null {
  if (hand.purlins !== undefined) return hand;
  if (places.length > STEEL_PURLINS_MAX || Math.max(...places) > STEEL_UP_M.max) return null;
  const give = idsFrom(hand);
  const purlins: { readonly id: PartId; readonly at: number }[] = [];
  for (const at of [...places].sort((a, b) => a - b)) {
    const id = give();
    if (id === null) return null;
    purlins.push({ id, at: toMm(at) });
  }
  const last = purlins[purlins.length - 1]?.id;
  return last === undefined ? { ...hand, purlins } : { ...hand, purlins, last };
}

/**
 * Purlins under each panel: every frame's count, or these tables' purlins written down where `placesOf`
 * lays them under every row of the table (`purlinPlacesOf`), by its leading row; `null` past what a
 * table's hand holds, so the person hears the design is full.
 */
export function steelPurlinsSet(
  document: StudioDocument,
  to: RowsTo,
  n: SteelPurlinCount,
  placesOf: (row: string) => readonly number[] | null,
): StudioDocument | null {
  if (to === 'all')
    return steelFramesChanged(document, (frame) =>
      frame.purlins === n ? frame : { ...frame, purlins: n },
    );
  let refused = false;
  const spaced = (hand: SteelHand, row: { readonly id: string }) => {
    const places = placesOf(row.id);
    if (places === null) return null;
    const { purlins: _old, ...rest } = hand;
    const written = handWithPurlins(rest, places);
    if (written === null) refused = true;
    return written;
  };
  const next = steelHandsChanged(document, to, spaced, null);
  return refused ? null : next;
}

/**
 * How every panel is held: clamps on the purlins, or bolts through the panel's own
 * holes — then the purlins stand at its hole spacing. One choice for the design, on every frame.
 */
export const steelHoldSet = (document: StudioDocument, hold: SteelHold): StudioDocument =>
  steelFramesChanged(document, (frame) => (frame.hold === hold ? frame : { ...frame, hold }));
