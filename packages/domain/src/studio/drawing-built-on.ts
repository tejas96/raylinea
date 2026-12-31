import { type BuiltDesign, builtChanges } from './drawing-built';
import { isClouded, withClouds } from './drawing-clouds';
import type { DrawingSheet } from './drawing-marks';
import { grouped } from './grouped';
import type { BuiltSince, ChangesTold, SiteChange } from './site-changes';
import type { DrawingCode } from './vocabulary';

/** What a set as built is told against: the design that the crew built from, and what a person wrote beside it. */
export interface BuiltAsk<Ask extends BuiltDesign> {
  /** `null`: no version was for construction, so there is nothing to compare with. */
  readonly before: {
    readonly since: BuiltSince;
    /** That version of the design, of the same place and market. */
    readonly ask: Ask;
  } | null;
  readonly byHand: readonly SiteChange[];
}

interface SetNow<Ask> {
  readonly ask: Ask;
  readonly drawings: readonly DrawingSheet[];
  /** What was signed with no cloud stays as it was signed, so it is not compared. */
  readonly signed: ReadonlySet<string>;
  /** The same drawings of the design that the crew built from. */
  readonly drawnOf: (ask: Ask) => readonly DrawingSheet[];
}

/** An older version that cannot be drawn is no fault of the design of now: the error says which one it is. */
function olderOf(
  draw: () => readonly DrawingSheet[],
  { version }: BuiltSince,
): readonly DrawingSheet[] {
  try {
    return draw();
  } catch (cause) {
    throw new Error(`the drawings of version ${version}, for construction, cannot be made`, {
      cause,
    });
  }
}

/** The sheets of a set with their clouds, and what its list of changes says. */
export function builtOn<Ask extends BuiltDesign>(
  { before, byHand }: BuiltAsk<Ask>,
  { ask, drawings: now, signed, drawnOf }: SetNow<Ask>,
): { readonly drawings: readonly DrawingSheet[]; readonly told: ChangesTold } {
  if (before === null) return { drawings: now, told: { inDesign: null, byHand } };
  const { since } = before;
  const compared = (code: DrawingCode) => !signed.has(code);
  const was = grouped(
    olderOf(() => drawnOf(before.ask), since),
    ({ code }) => code,
  );
  const drawings = [...grouped(now, ({ code }) => code)].flatMap(([code, sheets]) => {
    const old = was.get(code);
    return old === undefined || !compared(code) ? sheets : withClouds(sheets, old);
  });
  const codesWhere = (holds: (sheet: DrawingSheet) => boolean) =>
    new Set(drawings.filter(holds).map(({ code }) => code));
  const changes = builtChanges(before.ask, ask, {
    marked: codesWhere(isClouded),
    fresh: codesWhere(({ code }) => compared(code) && !was.has(code)),
  });
  return { drawings, told: { inDesign: { since, changes }, byHand } };
}
