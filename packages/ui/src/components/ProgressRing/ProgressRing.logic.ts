/** A share held between 0 and 1, so a figure past its whole still draws a closed ring. */
export function ringShare(share: number): number {
  if (!Number.isFinite(share)) return 0;
  return Math.min(1, Math.max(0, share));
}

/** How much of a count is done, 0–1; nothing to count is nothing done. */
export function doneShare(done: number, total: number): number {
  return total > 0 ? done / total : 0;
}
