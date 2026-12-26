import type { StudioDocument } from './document';
import type { PanelRow } from './panels';
import type { SteelReady } from './steel-frame';

/**
 * The kind of frame each row stands on, by the panel row's id: what says that people walk under a low
 * pergola too. `null` for a row with no steel, and for one only laid, which has no id yet.
 */
export function readyOfRow(
  document: StudioDocument,
): (row: Partial<Pick<PanelRow, 'id' | 'hold'>>) => SteelReady | null {
  const kinds = new Map(document.steel?.frames.map((frame) => [frame.id, frame.ready]));
  const frames = new Map(document.steel?.rows.map((own) => [own.row, own.frame]));
  return ({ id }) => {
    const frame = id === undefined ? undefined : frames.get(id);
    return frame === undefined ? null : (kinds.get(frame) ?? null);
  };
}
