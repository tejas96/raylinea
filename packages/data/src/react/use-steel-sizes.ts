'use client';
import type {
  History,
  SteelPick,
  SteelStepEvent,
  SteelStepState,
  StudioDocument,
} from '@raylinea/domain';
import { pointOf, type SteelAnswer } from '@raylinea/domain/studio-kernel';
import { useCallback, useMemo } from 'react';
import type { PanelsCommit } from './panels-commit';
import { useSameData } from './same-data';
import { STANDING } from './steel-card-keys';
import { jointMarksOf, steelPartOf } from './steel-joint-of';
import { steelMarksOf } from './steel-marks-of';
import { steelNumberOf } from './steel-number-of';
import { samePick } from './steel-pick';
import { steelSizesMoves } from './steel-sizes-moves';
import type {
  SteelPartView,
  SteelSizeKind,
  SteelSizeMark,
  SteelSizesView,
} from './steel-sizes-view';
import type { StepSteels } from './use-steel-made';

const NO_MARKS: readonly SteelSizeMark[] = [];
/** A picked bar no size stands for (a rafter, a purlin, a brace): its own length. */
const PICKED_ID = 'picked';

/** The sizes a row's sheet and its number set. */
const ROW_KINDS: ReadonlySet<SteelSizeKind> = new Set(['span', 'end']);

/** The picked part's own marks: the size that measures it, else its own length. */
function pickedOf(all: readonly SteelSizeMark[], part: SteelPartView | null) {
  if (part === null) return { ids: [], own: null };
  const kinds = part.part === 'leg' ? ['leg'] : ['weight'];
  const same = all.find(
    (mark) =>
      kinds.includes(mark.kind) &&
      mark.opens !== null &&
      'pick' in mark.opens &&
      samePick(mark.opens.pick, part.pick),
  );
  if (same !== undefined) return { ids: [same.id], own: null };
  return { ids: [PICKED_ID], own: part };
}

/**
 * The sizes on the design's own steel (`T-M05-005`): with *Sizes* on, every size of every row; with
 * it off, only the picked part's own, or the spacing and ends of the row whose numbers stand open.
 * `null` with none of these, or while the steel is not made.
 */
export function useSteelSizes(input: {
  readonly answer: SteelAnswer | null;
  readonly document: StudioDocument | null;
  readonly on: boolean;
  readonly pick: SteelPick | null;
  /** The table whose numbers stand open at the foot; its sheet holds the numbers, so its marks open none. */
  readonly row: number | null;
  readonly loads: ReadonlyMap<number, number>;
}): SteelSizesView | null {
  const { answer, on, pick, row, loads } = input;
  const rows = input.document?.panels?.rows;
  const part = useMemo(
    () => (answer === null || pick === null ? null : steelPartOf(answer.made, pick)),
    [answer, pick],
  );
  // Every row's sizes only while *Sizes* is on; with it off, the one table spoken of alone, so a change
  // of the steel never works out ten thousand sizes no one sees. The tilts come from the panel rows;
  // the rest from the maker's answer.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the marks read only the rows of the design
  const all = useMemo(() => {
    if (answer === null) return NO_MARKS;
    if (on) return steelMarksOf(answer, input.document, loads);
    const table = part?.pick.row ?? row;
    if (table === null || answer.made.rows[table] === undefined) return NO_MARKS;
    return steelMarksOf(answer, input.document, loads, table);
  }, [answer, rows, loads, on, part, row]);
  const groups = useMemo(() => {
    const by = new Map<string, SteelSizeMark[]>();
    for (const mark of all)
      if (mark.group !== undefined) by.set(mark.group, [...(by.get(mark.group) ?? []), mark]);
    return by;
  }, [all]);
  const jointOf = useCallback(
    (leg: number) => (answer === null ? NO_MARKS : jointMarksOf(answer, leg)),
    [answer],
  );
  return useMemo(() => {
    if (answer === null || (!on && part === null && row === null)) return null;
    if (!on && part === null) {
      const marks = all.flatMap((mark) =>
        ROW_KINDS.has(mark.kind) ? [{ ...mark, opens: null }] : [],
      );
      return { on, marks, groups, jointOf, picked: [], part };
    }
    const picked = pickedOf(all, part);
    const own = picked.own;
    const lengthM = own?.lengthM ?? null;
    const bar = own?.bars[0];
    const extra: SteelSizeMark[] =
      own === null || bar === undefined || lengthM === null
        ? []
        : [
            {
              id: PICKED_ID,
              kind: 'leg',
              table: own.pick.row,
              a: pointOf(answer.made.bars.from, bar),
              b: pointOf(answer.made.bars.to, bar),
              said: { kind: 'length', m: lengthM },
              opens: { pick: own.pick },
            },
          ];
    const marks = on
      ? [...all, ...extra]
      : [...all.filter((mark) => picked.ids.includes(mark.id)), ...extra];
    return { on, marks, groups, jointOf, picked: picked.ids, part };
  }, [answer, on, part, row, all, groups, jointOf]);
}

/**
 * The sizes as the Structure step holds them: the design's own steel's, never an offer's; the part
 * picked and the row's number open at the foot, and their acts.
 */
export function useStepSizes(input: {
  readonly here: boolean;
  readonly state: SteelStepState;
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly cardShown: boolean;
  readonly answers: StepSteels['answers'];
  readonly document: StudioDocument | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly editable: boolean;
  readonly commit: PanelsCommit;
  /** The kilos raised walkways put on their carrying legs' feet, by the leg's bar. */
  readonly loads: ReadonlyMap<number, number>;
}) {
  const { here, state, document } = input;
  const foot = here ? state.foot : null;
  const got = input.cardShown ? undefined : input.answers.get(STANDING);
  const answer = got === undefined || got === 'failed' ? null : got;
  const on = here && state.sizes;
  const sizes = useSteelSizes({
    answer,
    document,
    on,
    pick: foot?.kind === 'part' ? foot.pick : null,
    row: foot?.kind === 'row' || foot?.kind === 'number' ? foot.row : null,
    loads: input.loads,
  });
  const number = useSameData(steelNumberOf(document, answer?.made ?? null, foot));
  const moves = steelSizesMoves({
    ...{ state, dispatch: input.dispatch, commit: input.commit, editable: input.editable },
    document: () => input.latest.current?.present ?? null,
    made: answer?.made ?? null,
  });
  // A row's number holds the foot; a picked part stands in the bar's own place.
  const open = number !== null;
  return { on, sizes, number, moves, open };
}
