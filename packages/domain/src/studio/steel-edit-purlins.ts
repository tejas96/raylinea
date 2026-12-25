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
