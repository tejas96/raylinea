import type { StudioDocument } from './document';
import { roofPlaceOf } from './roof-kind';
import type { RoofScene } from './roof-scene';

/**
 * The roofs in the order a sheet draws them, the low ones first: what is over another roof hides it. A hole and a
 * separate part are cut out of their roof, so each comes right after it, however low it lies.
 */
export function seenOrder(
  document: StudioDocument,
  { levels }: Pick<RoofScene, 'levels'>,
  roofs: readonly number[],
): readonly number[] {
  const high = (i: number) => levels[i]?.topM ?? 0;
  const sorted = [...roofs].sort((a, b) => high(a) - high(b) || a - b);
  const cutFrom = (i: number): number | null => {
    const at = roofPlaceOf(document, document.roofs[i]?.partOf);
    return at === i || !sorted.includes(at) ? null : at;
  };
  // Links stored in a ring end where they began.
  const order = new Set<number>();
  const add = (i: number): void => {
    if (order.has(i)) return;
    order.add(i);
    for (const part of sorted) if (cutFrom(part) === i) add(part);
  };
  for (const i of sorted) if (cutFrom(i) === null) add(i);
  for (const i of sorted) add(i);
  return [...order];
}
