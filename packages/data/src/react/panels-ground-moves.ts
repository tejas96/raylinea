import {
  type EmptyReason,
  type PanelRow,
  type PanelsStepEvent,
  panelsLaidOn,
  panelsTakenOut,
  type RowDraft,
  rowsAdded,
  rowsMoved,
  type StudioDocument,
  safetyRemoved,
} from '@raylinea/domain';
import { aKey } from '../client/creation-key';
import { choiceOf } from './panels-asks';
import type { PanelsCommit } from './panels-commit';
import type { ChangeAt } from './panels-screen-view';
import type { PlaceAsked } from './use-empty-place';
import type { PanelWays } from './use-panel-ways';
import { LEVEL, type PanelsPlace, shutOn, takesOf } from './use-panels-place';

/** The step where what stands in the way is changed: a thing's, or that of an inverter or a battery. */
function inTheWay(reason: EmptyReason): readonly ChangeAt[] {
  if ('stood' in reason) return [{ stood: reason.stood }];
  return 'thing' in reason ? [{ thing: reason.thing }] : [];
}

/** What a person does with the line at the foot. */
export function placeGroundMoves(context: {
  readonly dispatch: (event: PanelsStepEvent) => void;
  readonly commit: PanelsCommit;
  readonly changeAt: (at: ChangeAt) => void;
  readonly asked: PlaceAsked | null;
  readonly now: PanelsPlace;
  readonly ways: PanelWays;
  /** The design with a rail along every open edge of a roof. */
  readonly railsOn: (document: StudioDocument, roof: string) => StudioDocument | null;
  /** Asks again for the layouts that could not be worked out. */
  readonly retry: () => void;
}) {
  const { dispatch, commit, changeAt, asked, now, ways } = context;
  const done = (made: boolean) => {
    if (made) dispatch({ type: 'close' });
  };
  /** The rows looked at in glass are the design's, with the rails that let them stand there. */
  const add = (
    rows: readonly RowDraft[],
    railed: (at: StudioDocument) => StudioDocument | null = (at) => at,
  ) => {
    if (asked === null || rows.length === 0) return;
    const { kind } = asked;
    const isNew = !asked.kinds.some(({ id }) => id === kind.id);
    const named = isNew ? { ...kind, id: aKey() } : kind;
    const placed = rows.map(
      (row): PanelRow => ({ ...row, id: aKey(), kind: named.id, setBy: 'person' }),
    );
    done(
      commit((at) => {
        const on = railed(at);
        return on === null ? null : rowsAdded(on, placed, named);
      }),
    );
  };
  /** The roof laid again whole, its rows closer. */
  const closer = () => {
    const layout = now.why?.instead ?? null;
    if (asked === null || layout === null) return;
    const { kind, foot } = asked;
    const on = foot.on;
    done(
      commit((at) => {
        const before = at.panels?.setups.find((setup) => setup.on === on);
        const rows = layout.rows.map((row): PanelRow => ({ ...row, id: aKey(), kind: kind.id }));
        return panelsLaidOn(at, {
          ...{ kind, rows, roofs: new Set([on]), stays: new Set() },
          setups: [
            {
              ...choiceOf(before, { closer: true }),
              ...{ on, kind: kind.id, hold: rows[0]?.hold ?? 'blocks' },
              want: { count: layout.order.length, setBy: 'person' },
            },
          ],
        });
      }),
    );
  };
  /** The card on this roof, with as many as it holds: the person slides back from there. */
  const openLaying = (on: string, to?: Parameters<typeof choiceOf>[1]) => {
    dispatch({ type: 'open_card', on, changes: 'layout' });
    if (to !== undefined) dispatch({ type: 'choose', roofs: [on], to });
    dispatch({ type: 'want', want: { from: 'roof', count: 0 } });
  };
  const whyAct = () => {
    const { why, place } = now;
    if (why === null || place === null || why.view.act === null) return;
    const { act, reason } = why.view;
    const { on } = place;
    switch (act.kind) {
      case 'change_gap':
        return changeAt({ roof: on, number: 'setback' });
      case 'change_type':
        return changeAt({ roof: on });
      case 'measure':
        return changeAt({ roof: on, ...(reason.kind === 'photo' ? { side: reason.side } : {}) });
      case 'move_thing':
      case 'change_thing':
      case 'move_stood':
        return inTheWay(reason).forEach(changeAt);
      case 'turn_on':
        return reason.kind === 'side_off' ? openLaying(on, { sidesOff: reason.others }) : undefined;
      case 'place_more':
        return openLaying(on);
      case 'lift':
      case 'use_shady':
      case 'add_more':
      case 'add_one':
        return add(why.adds);
      case 'closer':
        return closer();
      case 'show_way':
        return dispatch({ type: 'open_way' });
      case 'rail_top':
        // Beside a stair room the panels go on its top, not on the roof pressed.
        return add(why.adds, (at) =>
          context.railsOn(at, reason.kind === 'wall' ? reason.roof : on),
        );
      case 'way_up':
        return dispatch({ type: 'open_way_up' });
      case 'try_again':
        return context.retry();
      case 'free_area':
        return done(commit((at) => safetyRemoved(at, { kind: 'area', id: act.area })));
    }
  };
  return {
    whyAct,
    openWay: () => dispatch({ type: 'open_way' }),
    leaveShut: () => dispatch({ type: 'shut_left', which: now.shut.which }),
    /** Opens the way: the rows move apart, else the fewest panels come out. */
    clearWay: () => {
      const found = ways.now ?? [];
      const { opens } = now.way ?? { opens: null };
      if (opens === null) return;
      commit((at, rules) =>
        opens.kind === 'apart'
          ? rowsMoved(
              at,
              shutOn(found).flatMap((way) => way.apart ?? []),
            )
          : panelsTakenOut(at, takesOf(found), LEVEL, aKey, rules),
      );
    },
  };
}
