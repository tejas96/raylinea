import { type PanelsStepEvent, pairedCount, type RoofChoice } from '@raylinea/domain';
import { holdsFor, roofMountingOf } from '@raylinea/domain/studio-kernel';
import { sideKey } from './panel-card-tiles';
import type { ChangeAt, PanelsMoves } from './panels-screen-view';
import type { CardAsks } from './use-card-asks';
import type { CardNow } from './use-panel-card';

/** What a person does on the card: each choice is laid again at once, and nothing is saved. */
export function cardMoves(context: {
  readonly dispatch: (event: PanelsStepEvent) => void;
  readonly asks: CardAsks;
  readonly card: CardNow | null;
  readonly changeAt: (at: ChangeAt) => void;
}): Pick<
  PanelsMoves,
  | 'openCard'
  | 'changeLayout'
  | 'changeOn'
  | 'keepRows'
  | 'keepPanel'
  | 'pickLie'
  | 'pickHold'
  | 'pickWay'
  | 'useShady'
  | 'toggleSide'
  | 'wantPanels'
  | 'wantKwp'
  | 'typeHowMany'
  | 'showLines'
  | 'showMore'
  | 'pickMore'
  | 'measureRoof'
  | 'openWayUp'
> {
  const { dispatch, asks, card, changeAt } = context;
  const choose = (roofs: readonly string[], to: RoofChoice) =>
    dispatch({ type: 'choose', roofs, to });
  const flat = asks.roofs.filter((roof) => !roof.sloped && roof.hold !== null);
  const sloped = asks.roofs.filter((roof) => roof.sloped && roof.hold !== null);
  return {
    openCard: (roof) => dispatch({ type: 'open_card', on: roof ?? null }),
    changeLayout: () => dispatch({ type: 'open_card', on: null, changes: 'layout' }),
    changeOn: (on) => dispatch({ type: 'change_on', on }),
    keepRows: (keep) => dispatch({ type: 'keep_rows', keep }),
    keepPanel: () => dispatch({ type: 'close' }),
    pickLie: (lie) =>
      choose(
        flat.map(({ roof }) => roof.id),
        { lie },
      ),
    pickHold: (hold) =>
      choose(
        flat
          .filter(({ roof, material }) =>
            holdsFor(roofMountingOf(roof), false, material).includes(hold),
          )
          .map(({ roof }) => roof.id),
        { hold },
      ),
    pickWay: (way) =>
      choose(
        sloped.map(({ roof }) => roof.id),
        // Nobody's choice again: it goes over the one the design keeps.
        { way: way === 'best' ? undefined : way },
      ),
    useShady: () =>
      choose(
        asks.roofs.map(({ roof }) => roof.id),
        { shady: true },
      ),
    toggleSide: (key) => {
      const tiles = card?.view.sides ?? [];
      const pressed = tiles.find((tile) => tile.key === key);
      if (pressed === undefined || card === null) return;
      const on = tiles.filter((tile) => tile.on !== (tile === pressed));
      // A roof with every side off holds nothing: the last one stays.
      if (on.length === 0) return;
      const offer = card.layout?.roofs.find((roof) => roof.on === pressed.roof);
      const isOn = new Set(on.filter((tile) => tile.roof === pressed.roof).map((tile) => tile.key));
      const off = (offer?.sides ?? []).filter((side) => !isOn.has(sideKey(pressed.roof, side)));
      choose([pressed.roof], { sidesOff: off.map((side) => side.at) });
    },
    wantPanels: (count) => {
      const [layout, now] = [card?.layout ?? null, card?.view.count ?? 0];
      // One more of a tent is its other side too, and one fewer takes both.
      const whole = layout === null ? count : pairedCount(layout, count, count > now);
      dispatch({ type: 'want', want: { from: 'person', count: whole } });
    },
    wantKwp: (kwp) => dispatch({ type: 'want', want: { from: 'typed', kwp } }),
    typeHowMany: (on) => dispatch({ type: 'typing', on }),
    showLines: (open) => dispatch({ type: 'lines', open }),
    showMore: (open) => dispatch({ type: 'more', open, pick: null }),
    pickMore: (pick) => dispatch({ type: 'more', open: true, pick }),
    measureRoof: () => {
      const traced = asks.roofs.find(({ roof }) => roof.edges.includes('traced'))?.roof;
      if (traced === undefined) return;
      // They stood at the end of the slider: the card comes back with every panel the measured roof takes.
      dispatch({ type: 'want', want: { from: 'roof', count: card?.view.fits ?? 0 } });
      changeAt({ roof: traced.id, side: traced.edges.indexOf('traced') });
    },
    openWayUp: () => dispatch({ type: 'open_way_up' }),
  };
}
