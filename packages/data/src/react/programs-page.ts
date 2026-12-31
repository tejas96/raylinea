import { numbersMissing, programSheetsOf, type StudioDocument } from '@raylinea/domain';
import type { DrawingAsk } from '@raylinea/domain/studio-kernel';
import type { ProgramsShown } from './programs-view';
import type { SheetsWindowAt } from './use-result-window';

type ProgramsAt = Extract<SheetsWindowAt, { programs: string }>;

export const programsAt = (page: ProgramsShown['page']): ProgramsAt => ({
  ...{ tab: 'drawings', sheet: null, reader: null },
  programs: page,
});

/** What the page shows. `ask`: `null` while the steps before are worked out; until then it says that the design has all. */
export function programsOf(
  at: ProgramsAt,
  {
    ask,
    document,
    canType,
  }: {
    readonly ask: DrawingAsk | null;
    readonly document: StudioDocument | null;
    readonly canType: boolean;
  },
): ProgramsShown {
  const sheets = document === null ? [] : programSheetsOf(document);
  const models = sheets
    .filter(({ asks }) => asks.length > 0)
    .map(({ id, brand, model, asks }) => ({ id, brand, model, asks }));
  const bars = ask?.steel?.made.bars.count ?? 0;
  const stands = [document?.roofs, document?.objects, document?.panels?.rows];
  return {
    at: 'programs',
    page: models.length === 0 ? 'files' : at.programs,
    model: ask === null || stands.some((each) => each !== undefined && each.length > 0),
    steel: ask === null || bars > 0 ? 'bars' : ask.steel === null ? 'none' : 'no_bars',
    pvsyst: {
      hasPanel: document === null || sheets.some(({ of }) => of === 'panel'),
      ...{ models, missing: numbersMissing(models), canType },
    },
  };
}
