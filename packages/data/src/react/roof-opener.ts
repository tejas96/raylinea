import type { History, StudioDocument } from '@raylinea/domain';
import type { ChangeAt } from './panels-screen-view';
import type { useRoofStep } from './use-roof-step';
import type { useStudioSheet } from './use-studio-sheet';

/**
 * A roof opened from another step, to change what is in the way there: the length of one of its sides, one of
 * its numbers, or its sheet.
 */
export function roofOpenerOf(input: {
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly roof: Pick<ReturnType<typeof useRoofStep>['moves'], 'pickLength'>;
  readonly sheet: ReturnType<typeof useStudioSheet>;
}): (at: Extract<ChangeAt, { readonly roof: string }>) => void {
  const { latest, roof, sheet } = input;
  return ({ roof: id, side, number }) => {
    const index = latest.current?.present.roofs.findIndex((each) => each.id === id) ?? -1;
    if (side !== undefined) roof.pickLength(index, side);
    else if (number !== undefined) sheet.openNumber(index, number);
    else sheet.moves.openRoof(index);
  };
}
