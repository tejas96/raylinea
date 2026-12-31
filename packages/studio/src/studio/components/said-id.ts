/**
 * Each thing said is a new object from the studio, so the same words said again — the same
 * refusal after ×, the next Match a corner — are a new message and show again; the same object
 * keeps its number, so a message shown is never shown anew for a redraw. `0` for nothing said.
 */
const SAID_AT = new WeakMap<object, number>();
let saidCount = 0;

export function saidId(said: object | null): number {
  if (said === null) return 0;
  const known = SAID_AT.get(said);
  if (known !== undefined) return known;
  saidCount += 1;
  SAID_AT.set(said, saidCount);
  return saidCount;
}
