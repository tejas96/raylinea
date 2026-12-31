import { BOM_LEFT_STEP, type Bom, COUNTED_STEPS, type CountedStep } from '@raylinea/domain';
import type { ResultNote } from './result-note-view';
import type { SteelCounted } from './steel-read-of';
import type { StepRead } from './step-read';
import type { WiringCounted } from './wiring-counted';

/** What the two steps the result counts say of themselves. */
export interface ResultReads extends Readonly<Record<CountedStep, StepRead<unknown>>> {
  readonly structure: StepRead<SteelCounted>;
  readonly wiring: StepRead<WiringCounted>;
}

/** Whether the design's wiring has no meter. */
export const noMeterOf = (wiring: ResultReads['wiring']): boolean =>
  wiring.kind === 'made' && wiring.value.wired.wiring.grid === 'none';

/** What the Wiring step holds its way on for; `null`: there is no wiring, or it is not worked out. */
export const wiringFaultsOf = (wiring: ResultReads['wiring']): number | null =>
  wiring.kind === 'made' ? wiring.value.red : null;

/** The warnings of the site, all in one note: one press puts any of them right. */
function siteNoteOf([first, ...more]: WiringCounted['warns']): readonly ResultNote[] {
  return first === undefined ? [] : [{ kind: 'site', step: 'wiring', faults: [first, ...more] }];
}

/** What each step before says of itself, the most serious first: panels that no longer fit, rows their roof does not hold, what Structure has to check, faults, a step that failed, one not done, panels left over, what the site still needs, a house with no meter. */
export function notesOf(
  reads: ResultReads,
  {
    unfit,
    held,
    steelToCheck,
  }: { readonly unfit: number; readonly held: number; readonly steelToCheck: number },
): readonly ResultNote[] {
  const wired = reads.wiring.kind === 'made' ? reads.wiring.value : null;
  const failed = COUNTED_STEPS.flatMap((step): ResultNote[] => {
    const read: StepRead<unknown> = reads[step];
    return read.kind === 'failed' ? [{ kind: 'failed', step, retry: read.retry }] : [];
  });
  const notDone = COUNTED_STEPS.flatMap((step): ResultNote[] =>
    reads[step].kind === 'none' ? [{ kind: 'not_done', step }] : [],
  );
  const wiring = (kind: 'faults' | 'free', count: number): readonly ResultNote[] =>
    count > 0 ? [{ kind, step: 'wiring', count }] : [];
  // Rows held wrong have their own line, which leads to the same step.
  const steel = held === 0 && reads.structure.kind === 'made' ? steelToCheck : 0;
  return [
    ...(unfit > 0 ? [{ kind: 'unfit', step: 'panels', count: unfit } as const] : []),
    ...(held > 0 ? [{ kind: 'hold', step: 'structure', count: held } as const] : []),
    ...(steel > 0 ? [{ kind: 'to_check', step: 'structure', count: steel } as const] : []),
    ...wiring('faults', wired?.red ?? 0),
    ...failed,
    ...notDone,
    ...wiring('free', wired?.free ?? 0),
    ...siteNoteOf(wired?.warns ?? []),
    ...(noMeterOf(reads.wiring) ? [{ kind: 'no_meter', step: 'wiring' } as const] : []),
  ];
}

/** The one line over the first screen: the most serious; with neither step done it names both. */
export function firstNoteOf(notes: readonly ResultNote[]): ResultNote | null {
  const [first = null, ...others] = notes;
  if (first?.kind !== 'not_done') return first;
  const also = others.find((note) => note.kind === 'not_done');
  return also === undefined ? first : { ...first, also: also.step };
}

/** The notes over the BOM: the steps' own, and what they hold that no line counts. */
export const listNotesOf = (
  notes: readonly ResultNote[],
  bom: Bom | null,
): readonly ResultNote[] => [
  ...notes,
  ...COUNTED_STEPS.flatMap((step): ResultNote[] => {
    const own = bom?.left.filter(({ kind }) => BOM_LEFT_STEP[kind] === step) ?? [];
    return own.length === 0 ? [] : [{ kind: 'left', step, left: own }];
  }),
];
