import {
  type History,
  kindHeld,
  kwpShown,
  objectSpotAt,
  type PanelKind,
  type PanelRow,
  type PanelSetup,
  type PanelsLaid,
  type PanelsStepEvent,
  type PanelsStepState,
  panelsIn,
  panelsLaidOn,
  type RoofScene,
  type RowDraft,
  roofLeftEmpty,
  type SightAt,
  type StudioDocument,
  wayUpSet,
} from '@raylinea/domain';
import { aKey } from '../client/creation-key';
import { type PanelOffered, panelKindFrom } from './panel-kind-of';
import { choiceOf } from './panels-asks';
import type { PanelsCommit } from './panels-commit';
import type { PointerScale } from './roof-step-view';
import type { CardAsks } from './use-card-asks';
import type { CardNow } from './use-panel-card';

/** The card's yes, a roof left empty, and the place people come up: each one change, one Undo step. */

export interface PlaceContext {
  readonly state: PanelsStepState;
  readonly dispatch: (event: PanelsStepEvent) => void;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly commit: PanelsCommit;
  readonly asks: CardAsks;
  readonly card: CardNow | null;
  readonly panel: PanelOffered | null;
  readonly scene: RoofScene;
}

/** What the card chose for a roof, as the design keeps it. */
function setupOf(
  on: string,
  context: PlaceContext,
  kind: string,
  rows: readonly RowDraft[],
  before: PanelSetup | undefined,
): PanelSetup {
  const { state, asks } = context;
  const chosen = { ...choiceOf(before, state.card.choices[on]), ...context.card?.choices[on] };
  const roof = asks.roofs.find((one) => one.roof.id === on);
  const count = rows.filter((row) => row.on === on).reduce((sum, row) => sum + panelsIn(row), 0);
  const { want } = state.card;
  // With the number untouched, it is still that person's who set it before.
  const byPerson =
    want == null
      ? before?.want.setBy === 'person'
      : want.from === 'person' || want.from === 'typed';
  const { none: _none, lie: _lie, way, ...kept } = chosen;
  return {
    ...kept,
    ...(way === undefined ? {} : { way }),
    on,
    kind,
    hold: roof?.hold ?? 'blocks',
    want: { count, setBy: byPerson ? 'person' : 'system' },
    ...(roof === undefined || roof.sloped ? {} : { lie: asks.lie }),
  };
}

/** The layout on the card as the design takes it. */
function laidOf(document: StudioDocument, context: PlaceContext): PanelsLaid | null {
  const { card, panel, asks, state } = context;
  if (card === null || card.count === 0 || panel === null) return null;
  // Every row stays and none on offer is new: there is nothing to change. *More room* has its own rows.
  if (card.view.page === 'offer' && card.view.change?.rests != null) return null;
  const own = panelKindFrom(panel, aKey());
  const kind: PanelKind = kindHeld(document, own) ?? own;
  // A person's row with the new panel in its place is still that row.
  const held = new Map<RowDraft, string>(asks.kept.again.map((row) => [row, row.id]));
  const rows = card.rows.map(
    (row): PanelRow => ({ ...row, id: held.get(row) ?? aKey(), kind: kind.id }),
  );
  const setups = new Map((document.panels?.setups ?? []).map((setup) => [setup.on, setup]));
  const { want } = state.card;
  return {
    kind,
    roofs: new Set(asks.asks.map((ask) => ask.on)),
    rows,
    stays: new Set(asks.kept.stays.map(({ id }) => id)),
    setups: asks.roofs
      .filter((roof) => roof.hold !== null)
      .map(({ roof }) =>
        setupOf(roof.id, context, kind.id, [...asks.kept.stays, ...card.rows], setups.get(roof.id)),
      ),
    // A size typed for one roof is that roof's, never the design's.
    ...(want?.from === 'typed' && state.card.on === null ? { askedKwp: kwpShown(want.kwp) } : {}),
  };
}

/** How far a press may be off the place it means, in CSS pixels. */
const FINGER_PX = 14;
const MOUSE_PX = 4;

export function placeMoves(context: PlaceContext) {
  const { dispatch, latest, commit } = context;
  return {
    place: () => {
      const at = latest.current;
      const laid = at === null ? null : laidOf(at.present, context);
      if (laid === null || !commit((now) => panelsLaidOn(now, laid))) return;
      dispatch({ type: 'reset' });
    },
    leaveEmpty: (roof: string) => {
      const { panel } = context;
      if (panel === null) return;
      commit((now) => roofLeftEmpty(now, roof, panelKindFrom(panel, aKey())));
    },
    /** A tap on a place with no panel: why is it empty? Off the roofs, the line there goes. */
    askWhy: (sight: SightAt, scale: PointerScale | undefined): void => {
      const spot = objectSpotAt(context.scene, sight);
      const on = spot?.roof == null ? undefined : latest.current?.present.roofs[spot.roof];
      if (spot === null || on === undefined) {
        if (context.state.foot !== null) dispatch({ type: 'close' });
        return;
      }
      const reachPx = scale?.touch === true ? FINGER_PX : MOUSE_PX;
      const reachM = (scale?.metresPerPixel ?? 0) * reachPx;
      dispatch({ type: 'open_why', on: on.id, at: spot.at, reachM });
    },
    /** A tap on the model while it waits for where people come up; `true` when the step used it. */
    wayUpAt: (sight: SightAt): boolean => {
      const spot = objectSpotAt(context.scene, sight);
      const roof = spot === null || spot.roof === null ? null : spot.roof;
      const on = roof === null ? undefined : latest.current?.present.roofs[roof];
      if (spot === null || on === undefined) return false;
      return commit((now) => wayUpSet(now, on.id, spot.at, aKey()));
    },
  };
}
