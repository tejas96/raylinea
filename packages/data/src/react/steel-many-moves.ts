import {
  type CardLine,
  type SteelStepEvent,
  type SteelStepState,
  steelHandsTakenBack,
  steelRemoved,
  steelRemovedUnder,
} from '@raylinea/domain';
import type { PanelsCommit } from './panels-commit';
import { rowOpened, steelRailPickOf } from './steel-rails-of';
import type { SteelRowsMoves } from './steel-rows-moves-view';
import type { RowsSource } from './steel-rows-of';

/**
 * All steel, row by row, and many rows at once: a tap lights a
 * row, ticks pick rows, *Change them* opens the row's sheet for every picked row — one change goes to
 * each as its own hand, one Undo — and *All automatic* takes every hand back after its question.
 */
export function steelManyMoves(context: {
  readonly state: SteelStepState;
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly commit: PanelsCommit;
  readonly editable: boolean;
  readonly light: (table: number | null) => void;
  /** The line the card that changes the steel acts on, with its panel rows; `null` with several and none open. */
  readonly cardLine: Pick<CardLine, 'key' | 'rows'> | null;
  /** The design now and the steel its list was read off: a row on the roof's rails has no legs. */
  readonly source: () => RowsSource;
}): Pick<
  SteelRowsMoves,
  'openRows' | 'lightRow' | 'pickRows' | 'changeThem' | 'allAutomatic' | 'keepOwn' | 'noSteel'
> {
  const { state, dispatch } = context;
  return {
    openRows: () => {
      context.light(null);
      dispatch({ type: 'open_rows' });
    },
    lightRow: (table) => context.light(table),
    pickRows: (tables) =>
      dispatch({ type: 'pick_rows', rows: tables === null ? null : [...new Set(tables)] }),
    // The legs' sheet goes to the picked rows on legs; only rows all on the roof's rails open their supports.
    changeThem: () => {
      const picked = state.picked ?? [];
      const { made } = context.source();
      const first = picked.find((table) => steelRailPickOf(made, table) === null) ?? picked[0];
      if (first !== undefined && context.editable) dispatch(rowOpened(made, first, true));
    },
    allAutomatic: () => {
      if (context.editable) context.commit(steelHandsTakenBack);
    },
    keepOwn: (keep) => {
      if (context.cardLine !== null)
        dispatch({ type: 'keep_own', keep, line: context.cardLine.key });
    },
    // On one roof's frames only that roof's rows lose it. One Undo brings the steel back.
    noSteel: () => {
      const { cardLine } = context;
      if (!context.editable) return;
      context.commit((now) =>
        cardLine === null ? steelRemoved(now) : steelRemovedUnder(now, cardLine.rows),
      );
    },
  };
}
