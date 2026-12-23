'use client';
import {
  footLetsRows,
  PANELS_STEP_START,
  type PanelKind,
  type PanelRow,
  panelsStepAfter,
  rowAlone,
  rowsBeside,
} from '@raylinea/domain';
import { useEffect, useMemo, useReducer, useState } from 'react';
import type { AddMoves } from './panels-add-view';
import { cardMoves } from './panels-card-moves';
import { panelsCommitOf } from './panels-commit';
import { cutMoves } from './panels-cut-moves';
import { footMoves } from './panels-foot-moves';
import { footShown, groundShown, kindOnOffer } from './panels-foot-shown';
import { placeGroundMoves } from './panels-ground-moves';
import type { PanelsOnOffer } from './panels-on-offer';
import { pickerMoves } from './panels-picker-moves';
import { placeMoves } from './panels-place-moves';
import type { SafetyMoves } from './panels-safety-view';
import type { PanelsMoves, PanelsScreen } from './panels-screen-view';
import type { PanelsInput } from './panels-step-input';
import type { SunMoves } from './panels-sun-view';
import { retried, speaksOfEdges, tappedOn } from './panels-tap';
import { standingOf, totalOf } from './panels-total';
import type { RowMoves } from './row-hand-view';
import { useSameData, useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import { useBesideKept } from './use-beside-kept';
import { useCardAsks } from './use-card-asks';
import { cardAtEnd, useCardStart } from './use-card-start';
import { emptyRoofOf, useBareRoofs } from './use-empty-roof';
import { useGroundUnder } from './use-ground-under';
import { useMoreRoom } from './use-more-room';
import { bigSite, catalogState, useOwnPanel } from './use-own-panel';
import { cardOf } from './use-panel-card';
import { usePanelCatalog } from './use-panel-catalog';
import { cutNowOf, cutToldOf, useCutAsks } from './use-panel-cut';
import { usePanelLayouts } from './use-panel-layouts';
import { usePanelNews } from './use-panel-news';
import { pickerViewOf, usePickerShelf } from './use-panel-picker';
import { usePanelRights } from './use-panel-rights';
import { usePanelSuns } from './use-panel-suns';
import { useAddAsked, usePanelsAdd } from './use-panels-add';
import { cardWaits, useCutSeen, usePanelsOpening } from './use-panels-opening';
import { usePanelsAround, usePlaceAsked, useWhyWants } from './use-panels-place';
import { usePanelsSafety } from './use-panels-safety';
import { usePanelsSun } from './use-panels-sun';
import { useHandDesign, useRowHand } from './use-row-hand';
import { useRowsList } from './use-rows-list';

const NO_ROWS: readonly PanelRow[] = [];
const NO_KINDS: readonly PanelKind[] = [];
const NO_MARKS: readonly string[] = [];

/** The Panels step: its view and its acts (`T-M05-004`). Each change is one Undo step. */
export function usePanelsStep(input: PanelsInput): {
  readonly screen: PanelsScreen;
  readonly offer: PanelsOnOffer;
} {
  const { document, latest, here, editable, subject, ground, scene, sun, facts } = input;
  const [state, dispatch] = useReducer(panelsStepAfter, PANELS_STEP_START);
  const rows = document?.panels?.rows ?? NO_ROWS;
  const kinds = document?.panels?.kinds ?? NO_KINDS;
  const marksFirst = subject?.marksFirst ?? NO_MARKS;
  const filter = state.foot?.kind === 'picker' ? state.foot.picker.filter : null;
  const catalog = usePanelCatalog({ open: here, filter, marksFirst });
  const { own, setChosen } = useOwnPanel(document, catalog, state);

  const suns = usePanelSuns(here ? ground : null, rows, kinds);
  const standing = useMemo(
    () =>
      standingOf({
        rows: rows.filter((row) => state.card.on !== null && row.on !== state.card.on),
        ...{ kinds, suns, sun },
      }),
    [rows, kinds, suns, sun, state.card.on],
  );
  const cardInput = {
    standing,
    ...{ state, document, scene, facts, subject, catalog, marksFirst, sun },
    ...{ roofFacts: input.roofFacts, loadKw: input.loadKw, panel: own, southern: input.southern },
  };
  const design = useHandDesign(input.roofFacts, facts, input.pin);
  const asks = useCardAsks({ ...cardInput, suns, design });
  const big = useMemo(() => document !== null && bigSite(document), [document]);
  const picking = {
    ...{ state, document, design, catalog, own, askFor: asks.askFor, big, marksFirst },
    marksAsked: facts.netMetering.marks,
  };
  const shelf = usePickerShelf(picking);
  const { faults } = input;
  const groundUnder = useGroundUnder(document, scene);
  const cutInput = {
    ...{ document, scene, faults, facts: input.roofFacts, panel: facts, groundUnder },
    open: here && editable && state.foot?.kind === 'cut',
  };
  const cutAsks = useCutAsks(cutInput);
  const asked = usePlaceAsked(state, document, own);
  const read = useWhyWants(here ? ground : null, asked, document);
  const addAsked = useAddAsked(state, document, own);
  const bare = useBareRoofs(input, own);
  // The ways to make more room are worked out once the slider is at its end, behind what the card shows.
  const [atEnd, setAtEnd] = useState(false);
  const more = useMoreRoom({
    ...{ asks, document, scene, facts, roofFacts: input.roofFacts },
    open: atEnd && asks.open,
    latitude: input.pin?.latitude ?? 0,
  });
  const wanted = useMemo(
    () =>
      [
        ...[cutAsks.wanted, read.wants.place, read.wants.normal, addAsked.wanted],
        ...[...asks.lies, ...more].map((one) => one.wanted),
        ...[...shelf.wanted, ...bare.map((one) => one.wanted)],
      ].filter((one) => one !== null),
    [cutAsks.wanted, read, addAsked, asks.lies, more, shelf.wanted, bare],
  );
  const layouts = usePanelLayouts(here ? ground : null, wanted);
  const cardLayoutOf = useBesideKept(layouts.of, asks.kept.rows);
  // Worked out again for a new answer, a new choice or a new need, never for a map that moves.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the layouts' version stands for their answers
  const card = useMemo(
    () => cardOf(cardInput, asks, more, cardLayoutOf),
    [
      state,
      document,
      scene,
      subject,
      catalog.marks,
      sun,
      own,
      asks,
      more,
      standing,
      layouts.version,
    ],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: as the card above
  const cut = useMemo(
    () => cutNowOf(cutInput, cutAsks, layouts.of),
    [document, faults, cutAsks, cutInput.open, layouts.version],
  );

  useCardStart(cardInput, asks, cardLayoutOf, dispatch);
  const isAtEnd = cardAtEnd(card);
  useEffect(() => setAtEnd(isAtEnd), [isAtEnd]);

  const empty = document !== null && rows.length === 0;
  const asksCut = state.foot?.kind === 'cut';
  usePanelsOpening({
    here,
    editable,
    empty,
    cuts: faults.length,
    asksCut,
    dispatch,
    foot: state.foot,
    inHand: state.hand !== null,
    waits: cardWaits(state, document),
  });
  const seen = useCutSeen(here, faults.length);

  // biome-ignore lint/correctness/useExhaustiveDependencies: as the card above
  const total = useMemo(
    () => totalOf({ rows, kinds, own, suns, sun, empty: emptyRoofOf(bare, layouts.of) }),
    [rows, kinds, own, suns, sun, bare, layouts.version],
  );
  const around = usePanelsAround({
    ...{ here, editable, state, document, ground, rows, kinds, card, sun, layouts, asked, read },
    cardKind: asks.kind,
  });

  const pickerView = pickerViewOf(picking, shelf, layouts.of);
  const commit = panelsCommitOf(input);
  const place = placeMoves({
    ...{ state, dispatch, latest, commit, asks, card, panel: own, scene },
  });
  const rowHand = useRowHand({
    ...{ document, here, editable, dispatch, commit, scene, design, shown: input.shown },
    ...{ hand: state.hand, free: footLetsRows(state.foot), picking: state.foot?.kind === 'many' },
    ...{ stands: input.stands, flat: input.flat, asking: input.asking },
  });
  const safety = usePanelsSafety({
    ...{ state, document, shown: input.shown, scene, editable, dispatch, commit },
    ...{ facts: input.roofFacts, panel: facts, latitude: input.pin?.latitude ?? 0 },
    speaksOfEdges: speaksOfEdges(card, around.now),
  });
  const safetyMoves = useStableMoves<SafetyMoves>(safety.moves);
  const adding = usePanelsAdd({
    ...{ state, document, scene, editable, dispatch, commit, design },
    ...{ asked: addAsked, layoutOf: layouts.of },
  });
  const addMoves = useStableMoves<AddMoves>(adding.moves);
  const list = useRowsList(here ? state.foot : null, document, suns);
  const sunOn = usePanelsSun({
    ...{ state, document, shown: input.shown, scene, stands: input.stands, flat: input.flat },
    ...{ suns, ground, editable, facts, groundUnder, dispatch, commit },
  });
  const sunMoves = useStableMoves<SunMoves>(sunOn.moves);
  const told = usePanelNews({ kinds, here, editable, commit });
  const { close, back } = footMoves(state, here, dispatch);
  const rowMoves = useStableMoves<RowMoves>(rowHand.moves);
  const moves: PanelsMoves = useStableMoves<PanelsMoves>({
    ...cardMoves({ dispatch, asks, card, changeAt: input.changeAt }),
    ...pickerMoves({
      state,
      dispatch,
      commit,
      catalog,
      own,
      picker: pickerView,
      setChosen,
      design,
      stands: rows.length > 0,
    }),
    ...cutMoves({ dispatch, commit, faults, asks: cutAsks, now: cut }),
    ...placeGroundMoves({
      dispatch,
      commit,
      changeAt: input.changeAt,
      asked,
      now: around.now,
      ways: around.ways,
      railsOn: safety.railsOn,
    }),
    ...{ changeAt: input.changeAt, comeBack: input.comeBack, cutSeen: seen.see },
    ...told.moves,
    railOffer: () => safety.moves.railAll(asks.asks.map(({ on }) => on)),
    place: place.place,
    leaveEmpty: place.leaveEmpty,
    tapAt: (sight, near, scale) =>
      here &&
      tappedOn(
        {
          ...{ around, editable, place, rowHand, safety, adding, sunOn },
          offered: asks.open,
        },
        sight,
        near,
        scale,
      ),
    openRows: () => dispatch({ type: 'open_rows' }),
    openMany: () => dispatch({ type: 'open_many' }),
    retry: () => retried(catalog, layouts),
    close,
    back,
    leave: () => dispatch({ type: 'leave' }),
  });
  const rights = usePanelRights(editable);
  const atFoot = footShown(here, state, card, cut);
  // The same view through a drag: only what the bar says of the row in hand changes it.
  const row = useSameData(rowHand.bar);
  const screen = useSameFields<PanelsScreen>({
    ...{ row, rowMoves, safetyMoves, addMoves, list, add: adding.view },
    ...{ sun: sunOn.view, sunMoves, news: useSameData(told.news) },
    ...{
      rowCount: rows.length,
      picking: state.foot?.kind === 'many',
      rowLit: rowAlone(state.hand),
    },
    ...{ safety: safety.view, draw: safety.draw, item: safety.item },
    ...{ here, total, rights, moves, wayUp: around.wayUp, picker: pickerView },
    ...atFoot,
    ...groundShown(around.now, state.shutLeft),
    ...cutToldOf(faults, cutAsks),
    leadsBack: input.leadsBack,
    cutNote: seen.note && !input.leadsBack,
    catalog: catalogState(catalog),
  });
  const roofs = useMemo(() => new Set(asks.asks.map((ask) => ask.on)), [asks]);
  const stays = useMemo(() => new Set(asks.kept.stays.map(({ id }) => id)), [asks]);
  const kind = kindOnOffer([asks, cutAsks.wanted, asked, addAsked]);
  const { shown: ways, goes } = around;
  const adds = adding.adding ? adding.rows : around.adds;
  const beside = rowsBeside(state.hand);
  const { drawn: hand, rowsHeld } = rowHand;
  const offer = useSameFields<PanelsOnOffer>({
    ...{ card, kind, roofs, stays, ways, goes, cut, adds, hand, rowsHeld, beside },
    ...{ place: read.place, area: adding.area, safety: safety.drawn, sun: sunOn.drawn },
  });
  return { screen, offer };
}
