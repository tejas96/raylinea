'use client';
import {
  type History,
  historyEveryState,
  NO_STEEL_AWAY,
  type StructureFoot,
  type StudioDocument,
  steelAwayCount,
  steelAwayNumbered,
  steelAwayOf,
  steelAwaySeenEvery,
  steelSumsRenewed,
} from '@raylinea/domain';
import type { SteelAnswer } from '@raylinea/domain/studio-kernel';
import { useEffect, useMemo, useState } from 'react';
import { useSameData } from './same-data';
import { useStableMoves } from './stable-moves';
import { partsKept } from './steel-build-of';
import type { SteelPartsDrawn } from './steel-drawn';
import type { SteelFollowScreen } from './steel-follow-view';

/**
 * What changed under the steel while the Structure step was away: one note
 * names the rows — new steel, the steel a hand changed kept, changed on an older app, gone with their
 * panels. *Show* lights them on the 3D; *Show* or × writes their new sums into every state of the
 * history in one quiet save, never an Undo step, so the note comes once on any device and never again
 * on an Undo or a Redo. Sums of another method are taken again the same quiet way when the step opens.
 * A reader who may not change the design sees the note, and × only puts it away here. The step list's
 * amber dot counts the same rows, from any step.
 */

export function useSteelFollow(input: {
  readonly here: boolean;
  readonly document: StudioDocument | null;
  /** A change is held for a question: its rows are not gone before the answer, so nothing is counted. */
  readonly asking: boolean;
  readonly editable: boolean;
  readonly latest: { readonly current: History<StudioDocument> | null };
  /** A quiet write: shown, saved for an editor, never an Undo step. */
  readonly system: (next: History<StudioDocument>) => void;
  readonly foot: StructureFoot | null;
  /** The design's own steel, as the maker answered it: the rows lit are drawn from it. */
  readonly answer: SteelAnswer | null;
}): { readonly screen: SteelFollowScreen; readonly lit: SteelPartsDrawn | null } {
  const { here, document, asking, foot, answer } = input;
  const away = useMemo(
    () => (document === null || asking ? NO_STEEL_AWAY : steelAwayOf(document)),
    [document, asking],
  );
  const numbered = useMemo(
    () => (document === null ? null : steelAwayNumbered(document, away)),
    [document, away],
  );
  const count = numbered === null ? 0 : steelAwayCount(numbered);
  // A reader's × puts the note away for this opening only: nothing is saved for them.
  const [put, setPut] = useState(false);
  const [lit, setLit] = useState<readonly string[] | null>(null);
  // The rows stay lit until something opens at the foot, or the step is left.
  useEffect(() => {
    if (!here || foot !== null) setLit(null);
  }, [here, foot]);
  const quiet = here && foot === null && count > 0 && !put;
  const note = useSameData(quiet ? numbered : null);
  const moves = useStableMoves({
    show: () => {
      setLit([...away.fresh, ...away.kept]);
      seenNow();
    },
    seen: () => seenNow(),
  });
  function seenNow() {
    const at = input.latest.current;
    if (!input.editable || at === null) {
      setPut(true);
      return;
    }
    const seen = steelAwaySeenEvery(at);
    if (seen !== at) input.system(seen);
  }
  // Sums of another method name nothing; the step takes them again once, quietly, for an editor.
  const { editable, latest, system } = input;
  useEffect(() => {
    const at = latest.current;
    if (!here || !editable || at === null || document === null) return;
    const renewed = historyEveryState(at, steelSumsRenewed);
    if (renewed !== at) system(renewed);
  }, [here, editable, document, latest, system]);
  const shown = useMemo(() => {
    if (lit === null || answer === null || lit.length === 0) return null;
    const rows = new Set(lit);
    const tables = new Set(
      answer.made.rows.flatMap((table, at) =>
        table.rows.some((row) => rows.has(row)) ? [at] : [],
      ),
    );
    const { made } = answer;
    return partsKept(
      made,
      (bar) => tables.has(made.bars.row[bar] as number),
      (spot) => tables.has(made.spots.row[spot] as number),
    );
  }, [lit, answer]);
  const screen = useMemo(() => ({ note, count, moves }), [note, count, moves]);
  return { screen, lit: shown };
}
