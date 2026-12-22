import { MM_PER_M } from '../format/measurement';
import type { StudioDocument } from './document';
import { type PanelSize, panelSizeOf } from './panel-rows';
import type { PanelFacts, PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import type { PartId, SteelFrame, SteelHand, SteelHold, SteelPurlinCount } from './steel';
import { toMm } from './steel-edit';
import { idsFrom } from './steel-edit-lines';
import { frameOfRow, type RowsTo, steelFramesChanged, steelHandsChanged } from './steel-edit-rows';

/**
 * A row's purlins by hand (`T-M05-005`): how many under each panel, for every frame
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

/** Every purlin of a row as its frame lays it, `n` under each tier; `null` without the panel's size. */
export function purlinPlacesOf(
  frame: Pick<SteelFrame, 'hold' | 'clampShare' | 'purlins'>,
  row: Pick<PanelRow, 'way' | 'up' | 'gap'>,
  spec: Pick<PanelFacts, 'lengthMm' | 'widthMm' | 'holeSpacingMm'> | undefined,
  n: number = frame.purlins,
): number[] | null {
  const size = spec === undefined ? null : panelSizeOf(spec, row.way);
  if (size === null || spec === undefined) return null;
  const holes = spec.holeSpacingMm == null ? null : spec.holeSpacingMm / MM_PER_M;
  const pitch = size.upM + row.gap.metres;
  return Array.from({ length: row.up }, (_, tier) =>
    purlinsUnderTier(frame, size, holes, tier * pitch, n),
  ).flat();
}

/** The hand with its purlins written down at `places`, each with an id it keeps; `null` past the ids. */
export function handWithPurlins(hand: SteelHand, places: readonly number[]): SteelHand | null {
  if (hand.purlins !== undefined) return hand;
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
 * Purlins under each panel: every frame's count, or these rows' purlins laid by it; `null` past a row's
 * ids, so the person hears the design is full.
 */
export function steelPurlinsSet(
  document: StudioDocument,
  to: RowsTo,
  n: SteelPurlinCount,
): StudioDocument | null {
  if (to === 'all')
    return steelFramesChanged(document, (frame) =>
      frame.purlins === n ? frame : { ...frame, purlins: n },
    );
  const panels = panelsOf(document);
  const frameOf = frameOfRow(document);
  let refused = false;
  const spaced = (hand: SteelHand, row: PanelRow) => {
    const frame = frameOf(row.id);
    const spec = panels.kinds.find((kind) => kind.id === row.kind)?.spec;
    const places = frame === undefined ? null : purlinPlacesOf(frame, row, spec, n);
    if (places === null) return null;
    const { purlins: _old, ...rest } = hand;
    const written = handWithPurlins(rest, places);
    // Past the ids a row holds: refused, so the person hears the design is full.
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
