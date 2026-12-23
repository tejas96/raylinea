import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';

/**
 * Where the tape starts on a roof where no two walls meet near the steel, or the corner is blocked:
 * any two points a person taps — the start, and the way it runs. The roof's floor
 * keeps them (`floors[].start`), so the leg plan reads every leg from there. One Undo step.
 */
export function steelTapeStarted(
  document: StudioDocument,
  roof: string,
  at: GroundPoint,
  toward: GroundPoint,
): StudioDocument | null {
  const steel = document.steel;
  if (steel === undefined || (at.east === toward.east && at.north === toward.north))
    return document;
  const start = [{ at, toward }];
  // The roof's own floor keeps it, not a side's: the tape runs over the whole roof.
  const had = steel.floors.some((floor) => floor.on === roof && floor.side === undefined);
  const floors = had
    ? steel.floors.map((floor) =>
        floor.on === roof && floor.side === undefined ? { ...floor, start } : floor,
      )
    : [...steel.floors, { on: roof, start }];
  return { ...document, steel: { ...steel, floors } };
}
