import { type BoughtThing, boughtKeyOf, type ShownBom, type ShownLine } from '@raylinea/domain';
import { boughtOf } from '@raylinea/domain/studio-kernel';
import { lineIn } from './bom-lines-of';

/** A person called it so: an item of their own, or the model they buy in place of the design's. */
const calledByHand = (line: ShownLine | null): boolean =>
  line !== null && (line.from === 'own' || line.words.name !== undefined);

/**
 * What a line was bought as, and is under its new name: a rate is held by the name, and the line is the same
 * one. `null` where nothing goes along: it is bought as before, or it is another thing now with a price of its
 * own, as another model than the design's, or the thing of a line that is there.
 */
export function renamedOf(
  key: string,
  before: ShownBom,
  after: ShownBom,
): { readonly from: BoughtThing; readonly to: BoughtThing } | null {
  const lines = boughtOf(after).lines;
  const from = boughtOf(before).lines.find((line) => line.key === key)?.thing;
  const to = lines.find((line) => line.key === key)?.thing;
  if (from === undefined || to === undefined) return null;
  const now = boughtKeyOf(to);
  if (boughtKeyOf(from) === now) return null;
  if (!calledByHand(lineIn(before, key)) || !calledByHand(lineIn(after, key))) return null;
  const taken = lines.some((line) => line.key !== key && boughtKeyOf(line.thing) === now);
  return taken ? null : { from, to };
}
