import { useState } from 'react';

type Kept = { readonly before: readonly (object | null)[]; readonly current: object | null };

const sameAsks = (a: readonly (object | null)[], b: readonly (object | null)[]) =>
  a.length === b.length && a.every((ask, i) => ask === b[i]);

/**
 * The frame the camera answers now: the newest ask of the ones given — a roof closed, a sheet
 * opened, typing, a picture landed — so a later ask always wins over an older one still standing.
 * When the newest clears, the first still standing in the order given takes over.
 */
export function useNewestFrame(asks: readonly (object | null)[]): object | null {
  // Carried from render to render as state, moved on only when an ask changes: a render run twice
  // or thrown away leaves the frame shown as it was.
  const [kept, setKept] = useState<Kept>({ before: [], current: null });
  if (sameAsks(kept.before, asks)) return kept.current;
  const fresh = asks.find((ask, i) => ask !== null && ask !== kept.before[i]);
  const standing = kept.current !== null && asks.includes(kept.current) ? kept.current : null;
  const current = fresh ?? standing ?? asks.find((ask) => ask !== null) ?? null;
  setKept({ before: asks, current });
  return current;
}

/**
 * A roof's sheet, Roofs or the picker frames the roofs above it: again once its room is measured,
 * as it is taller than the bar it replaces.
 */
export function useSheetFraming(
  panelUp: boolean,
  sheetFrame: object | null,
  roomBottom: number,
): object | null {
  // A new frame is asked when one of these changes.
  const asks: readonly unknown[] = [panelUp, sheetFrame, roomBottom];
  const [kept, setKept] = useState<{ asks: readonly unknown[]; framing: object | null }>(() => ({
    asks,
    framing: panelUp ? {} : null,
  }));
  if (kept.asks.length === asks.length && kept.asks.every((ask, i) => ask === asks[i])) {
    return kept.framing;
  }
  const framing = panelUp ? {} : null;
  setKept({ asks, framing });
  return framing;
}
