import {
  kindHeld,
  kindNamed,
  NO_PANEL_FILTER,
  type PanelsStepEvent,
  type PanelsStepState,
  panelsInRows,
  type RowStop,
  rowsRemade,
  wantKept,
} from '@raylinea/domain';
import { type HandDesign, handReadyOf, rowsWithKind } from '@raylinea/domain/studio-kernel';
import { aKey } from '../client/creation-key';
import { type PanelOffered, panelKindFrom } from './panel-kind-of';
import type { PanelsCommit } from './panels-commit';
import type { PanelPicker, PanelsMoves } from './panels-screen-view';
import type { PanelCatalog } from './use-panel-catalog';

/** What a person does on the panel picker (`T-M05-004`): nothing changes until *Use this panel*. */
export function pickerMoves(context: {
  readonly state: PanelsStepState;
  readonly dispatch: (event: PanelsStepEvent) => void;
  readonly catalog: PanelCatalog;
  /** The panel the step lays with now. */
  readonly own: PanelOffered | null;
  readonly picker: PanelPicker | null;
  readonly setChosen: (panel: PanelOffered) => void;
  readonly commit: PanelsCommit;
  /** The design holds rows already. */
  readonly stands: boolean;
  /** The design as a row of it is changed; `null` before the pin is read. */
  readonly design: Omit<HandDesign, 'document'> | null;
}): Pick<
  PanelsMoves,
  | 'openPicker'
  | 'pickPanel'
  | 'pickerPage'
  | 'filter'
  | 'toggleFilter'
  | 'clearFilter'
  | 'search'
  | 'morePanels'
  | 'fillFact'
  | 'usePanel'
  | 'panelAdded'
> {
  const { state, dispatch, catalog, own, picker, setChosen } = context;
  return {
    openPicker: () => dispatch({ type: 'open_picker', picked: own?.key ?? null, row: null }),
    pickPanel: (key) => dispatch({ type: 'pick_panel', key }),
    pickerPage: (page) => dispatch({ type: 'picker_page', page }),
    filter: (to) => dispatch({ type: 'filter', to }),
    toggleFilter: () => dispatch({ type: 'toggle_filter' }),
    clearFilter: () => dispatch({ type: 'filter', to: NO_PANEL_FILTER }),
    search: (open) => dispatch({ type: 'search', open }),
    morePanels: () => {
      if (catalog.hasMore && !catalog.loadingMore) catalog.more();
    },
    fillFact: (fact, value) => {
      const key = picker?.picked?.key;
      if (key !== undefined) dispatch({ type: 'fill_fact', key, fact, value });
    },
    usePanel: () => {
      const picked = picker?.picked ?? null;
      const foot = state.foot?.kind === 'picker' ? state.foot : null;
      if (picked === null || !picked.sized || foot === null) return;
      if (foot.row !== null) {
        dispatch({ type: 'close' });
        if (context.design !== null) givePanel(context, foot.row, picked, context.design);
      } else if (foot.from === 'pill' && context.stands) swapPanel(context, picked);
      else {
        setChosen(picked);
        // A size typed and a number a person set stay; one worked out from the need is worked out again.
        dispatch({ type: 'want', want: wantKept(state.card.want) });
        dispatch({ type: 'close' });
      }
    },
    panelAdded: (key) => dispatch({ type: 'pick_panel', key }),
  };
}

/** Rows stand already: now and new are shown side by side, and nothing changes before the yes. */
function swapPanel(
  { state, dispatch, own, setChosen }: Parameters<typeof pickerMoves>[0],
  picked: PanelOffered,
): void {
  dispatch({ type: 'close' });
  if (picked.key === own?.key && state.filled[picked.key] === undefined) return;
  setChosen(picked);
  dispatch({ type: 'open_card', on: null, changes: 'panel' });
}

/** Another panel for the rows in hand: in their places, as long as each fits there; said where one is shorter. */
function givePanel(
  { dispatch, commit, state }: Parameters<typeof pickerMoves>[0],
  id: string,
  panel: PanelOffered,
  design: Omit<HandDesign, 'document'>,
): void {
  const fresh = panelKindFrom(panel, aKey());
  let stop: RowStop | null = null;
  commit((now, rules) => {
    const kind = kindHeld(now, fresh) ?? fresh;
    const named = kindNamed(now, kind);
    const ready =
      named === null ? null : handReadyOf({ ...design, document: named }, id, state.hand?.others);
    if (named === null) return null;
    if (ready === null) return now;
    const { rows, changes } = rowsWithKind(ready, kind.id);
    const before = panelsInRows([ready.row, ...ready.others]);
    const kept = [ready.row, ...ready.others].filter((row) =>
      rows.every((each) => each.id !== row.id),
    );
    if (rows.length === 0) {
      stop = { why: 'no_room', with: null };
      return now;
    }
    if (panelsInRows([...rows, ...kept]) < before) stop = { why: 'fewer', with: null };
    return rowsRemade(named, changes, rules);
  });
  dispatch({ type: 'row_stop', stop });
}
