import type { Roof, StudioDocument } from './document';
import { roofSidesOf } from './roof-kind';
import type { RoofFacts } from './roof-levels';
import { PARAPET_CHECK_ABOVE_M } from './roof-numbers';
import { type EdgeStretch, parapetNow } from './roof-open-edges';
import type { RoofsWorked } from './roof-worked';

/**
 * A wall at a roof's edge whose height is only the studio's first guess (`T-M05-002`, `T-M05-004`): one
 * rule for the card that offers panels, the Roofs list, the roof's and the side's sheet and the step
 * list. A height a person set is known, and never waits.
 */

/** What the rule reads: the design, the market's roof facts, and each roof's edge split into stretches. */
export interface WallsRead {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly worked: Pick<RoofsWorked, 'edges'>;
}

/** The heights of a roof's guessed walls, on every side or on `side` alone. */
function guessedOn({ document, facts, worked }: WallsRead, index: number, side?: number): number[] {
  const roof = document.roofs[index] as Roof;
  const parapet = parapetNow(document, roof, facts);
  if (parapet.byPerson || parapet.build === 'railing') return [];
  const own = roofSidesOf(roof);
  const guessed = (edge: EdgeStretch) => edge.wall && edge.other === null && edge.state === 'open';
  return (worked.edges[index] ?? []).flatMap((stretches, at) =>
    (side === undefined || side === at) && own[at]?.parapetM === undefined
      ? stretches.filter(guessed).map((edge) => edge.metres)
      : [],
  );
}

/** Whether a wall that stops a fall from the roof stands only by a guess: panels there count on it. */
export const wallUncheckedOn = (read: WallsRead, index: number): boolean =>
  guessedOn(read, index).some((metres) => metres >= read.facts.fallWallM);

/**
 * Whether a guessed wall of the roof waits for a person: one that stops a fall where panels stand on the
 * roof, and a tall one anywhere, as it throws a long shadow. `side`: that side's alone.
 */
export function wallWaitsOn(read: WallsRead, index: number, side?: number): boolean {
  const guessed = guessedOn(read, index, side);
  if (guessed.some((metres) => metres > PARAPET_CHECK_ABOVE_M)) return true;
  if (!guessed.some((metres) => metres >= read.facts.fallWallM)) return false;
  const { id } = read.document.roofs[index] as Roof;
  return (read.document.panels?.rows ?? []).some((row) => row.on === id);
}
