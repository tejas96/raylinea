import { type PanelRow, panelsOf, type RowHand, rowsInHand } from '@raylinea/domain';
import { rowsUnderBox } from './panel-hit';
import type { RowHandInput } from './row-hand-held';
import type { RowMoves } from './row-hand-view';

/** Which rows are in hand: one by a tap, several by a box, or all of them. */
export function rowPicks(
  input: Pick<RowHandInput, 'document' | 'dispatch' | 'stands'>,
  hand: RowHand | null,
): {
  readonly inHand: ReadonlySet<string>;
  readonly pick: (rows: readonly string[]) => void;
  /** One more picked, or one let go. */
  readonly toggle: (id: string) => void;
} & Pick<RowMoves, 'pickAll' | 'pickBox'> {
  const { document, dispatch, stands } = input;
  const inHand = new Set(rowsInHand(hand));
  const pick = (rows: readonly string[]): void => dispatch({ type: 'pick_rows', rows });
  /** The rows a box or *Pick all* takes: never one a person locked. */
  const openRows = (): readonly PanelRow[] =>
    document === null ? [] : panelsOf(document).rows.filter(({ locked }) => locked !== true);
  return {
    inHand,
    pick,
    pickAll: () => pick(openRows().map(({ id }) => id)),
    pickBox: (corners) => {
      const under = rowsUnderBox(stands, corners);
      pick(openRows().flatMap(({ id }) => (under.has(id) ? [id] : [])));
    },
    toggle: (id) => {
      if (inHand.has(id)) pick([...inHand].filter((each) => each !== id));
      else if (inHand.size > 0 && !openRows().some((each) => each.id === id)) {
        dispatch({ type: 'row_stop', stop: { why: 'locked', with: null } });
      } else pick([...inHand, id]);
    },
  };
}
