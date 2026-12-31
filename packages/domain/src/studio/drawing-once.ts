import type { DrawingSheet } from './drawing-marks';
import type { DrawingWords } from './drawing-words';
import type { DrawingCode } from './vocabulary';

/** What sheets were drawn for: the drawings, and the words. */
interface DrawnOf {
  readonly only: readonly DrawingCode[];
  readonly words: DrawingWords;
}

interface Kept {
  readonly words: DrawingWords;
  readonly set: string;
  readonly drawings: readonly DrawingSheet[];
}

const keptOf = new WeakMap<object, Kept>();

/**
 * The sheets of the design that the crew built from. It stays as it is while the design of now changes, so what was
 * drawn of it last is not drawn again.
 */
export function drawnOnce(
  ask: object,
  { only, words }: DrawnOf,
  draw: () => readonly DrawingSheet[],
): readonly DrawingSheet[] {
  const set = only.join();
  const kept = keptOf.get(ask);
  if (kept?.words === words && kept.set === set) return kept.drawings;
  const drawings = draw();
  keptOf.set(ask, { words, set, drawings });
  return drawings;
}
