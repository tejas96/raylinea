import type { SteelScreen } from './steel-screen-view';

/**
 * Opens what waits for a look in the Structure step: the one part that holds all of it, else *More*, which
 * counts it at each. A reader who may only look has the notes alone. What changed while the step was away
 * is told at the foot by itself, so nothing opens over it.
 */
export function openSteelWaiting({
  editable,
  notesToLook,
  walks,
  hand,
  follow,
  moves,
}: Pick<SteelScreen, 'editable' | 'notesToLook' | 'walks' | 'hand' | 'follow' | 'moves'>): void {
  if (follow.count > 0) return;
  const waits: readonly (() => void)[] = [
    ...(notesToLook > 0 ? [moves.openNotes] : []),
    ...(editable && walks.toLook > 0 ? [walks.moves.open] : []),
    ...(editable && hand.rodsLow > 0 ? [() => hand.moves.openRod(null)] : []),
  ];
  const [only, ...others] = waits;
  if (others.length > 0) moves.openMore();
  else only?.();
}
