'use client';
import {
  type Coordinate,
  type FormatPack,
  type History,
  type RoofFacts,
  type RoofScene,
  STEEL_STEP_START,
  type SteelCardNote,
  type SteelOwnSheet,
  type SteelStepEvent,
  type SteelTiedWhy,
  type StepInHand,
  type StudioDocument,
  type StudioSteel,
  type StudioView,
  steelAskStartsOf,
  steelStepAfter,
} from '@raylinea/domain';
import { useEffect, useMemo, useReducer, useState } from 'react';
import { type DesignChange, panelsCommitOf } from './panels-commit';
import { useSameData, useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { HeatC } from './steel-acts-shown';
import { openAmongOf, STANDING } from './steel-card-keys';
import { rowsOnLines } from './steel-card-leads';
import { changeOf, leadLinesOf } from './steel-change-of';
import { actedLineOf, changeSpanMoves, changeSpansOf } from './steel-change-span';
import type { SteelDrawn } from './steel-drawn';
import { steelOfferMoves } from './steel-offer-moves';
import type { SteelOwnSaid } from './steel-own-said';
import type { SteelCardView, SteelPlace, SteelScreen, SteelStorm } from './steel-screen-view';
import { STEEL_PLACES } from './steel-screen-view';
import {
  barOf,
  cardFrameOf,
  cardOf,
  notesShownOf,
  steelCardShown,
  steelNowOf,
  steelSaidOf,
} from './steel-step-shown';
import { stormSaidOf } from './steel-tied';
import { quietWriteOf } from './steel-walks-page';
import { useCardOwns } from './use-card-owns';
import { useDesignWalked } from './use-design-walked';
import type { PanelGround } from './use-panel-design';
import { useSettled } from './use-settled';
import { useAheadOffers, useSteelAhead } from './use-steel-ahead';
import { useCardSource, useSteelCard } from './use-steel-card';
import { useSteelFlash } from './use-steel-flash';
import { useSteelFloorDrawn } from './use-steel-floor-drawn';
import { useSteelLegs } from './use-steel-legs';
import { type StepSteels, steelChosen, useSteelMade } from './use-steel-made';
import { useSteelRoofs } from './use-steel-roofs';
import { useSteelRows } from './use-steel-rows';
import { useStepSizes } from './use-steel-sizes';
import { useSteelStepDrawn } from './use-steel-step-drawn';
import { useSteelTurn } from './use-steel-turn';
import { useSteelViews } from './use-steel-views';
import { useSteelWalks } from './use-steel-walks';

/** What the Structure step reads of the studio it stands in. */
export interface SteelInput {
  readonly designId: string;
  readonly document: StudioDocument | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly change: DesignChange;
  /** A quiet write: shown, saved for an editor, never an Undo step (a walkway offer put off). */
  readonly system: (next: History<StudioDocument>) => void;
  readonly setFull: (full: boolean) => void;
  /** The Structure step is in hand. */
  readonly here: boolean;
  /** The step before it is in hand: the first card's steel is made ahead (`useSteelAhead`). */
  readonly ahead: boolean;
  /** A step after it is in hand, which draws the design's own steel: Wiring leads its cables down a leg, Result counts it. */
  readonly shown: boolean;
  /** What the customer sees is open over the step. */
  readonly customer: boolean;
  readonly editable: boolean;
  readonly facts: RoofFacts;
  readonly formats: FormatPack;
  readonly latitude: number;
  /** The roofs as the 3D draws them: a walkway stands on their floors. */
  readonly scene: RoofScene;
  readonly view: StudioView;
  readonly see: (view: StudioView) => void;
  readonly toStep: (step: StepInHand) => boolean;
  /** The code's wind of the place, each band in km/h; `null` where the site's weather does not say it. */
  readonly windKmh: readonly number[] | null;
  /** Block feet start tied into the slab, and why; `null`: they start plain. */
  readonly tied: SteelTiedWhy | null;
  /**
   * The storm facts the feet start from are not in: still asked, the weather could not be read (`retry`
   * asks again), or one is not known once the asking is done; `null` once they are, or feet start tied.
   * The card and the feet's sheet say so: plain feet are never a silent start.
   */
  readonly storm: SteelStorm | null;
  /** The design's pin: a row's height is read with the winter sun of its place. */
  readonly pin: Coordinate | null;
  /** The coldest night and the hottest air of the place; `null` while its weather does not say them. */
  readonly heat: HeatC | null;
  /** How far the sea is, km: near it Parts lists a nylon washer under each clamp on zinc; `null`: not known. */
  readonly seaKm: number | null;
  /** What the Panels step's layout stands on: the card's turned count is laid on it (`R19`). */
  readonly ground: PanelGround | null;
}

/** "Making the steel…" says itself only once the maker takes longer than this. */
const MAKING_SAID_MS = 400;
/**
 * What the studio's steel adds round the step: the weather, what changed while away, own frames, the
 * engineer's list, and what holds the foot once all of them are in.
 */
type SteelAround = 'weather' | 'follow' | 'frames' | 'engineer' | 'held' | 'footOpen';
const NO_NOTES: readonly SteelCardNote[] = [];

/** A place on the bar: Sizes turns the marks on or off; each other place opens its own view at the foot. */
function placeOpened(dispatch: (event: SteelStepEvent) => void, place: SteelPlace) {
  if (place === 'sizes') dispatch({ type: 'sizes' });
  else if (place === 'weather') dispatch({ type: 'open_weather' });
  else dispatch({ type: 'open_view', view: place });
}

/** The design's own steel as the maker made it, `null` while the card stands or it is not in; and whether the maker failed on it. */
function ownAnswerOf(steels: StepSteels, cardShown: boolean) {
  const got = cardShown ? undefined : steels.answers.get(STANDING);
  return got === 'failed' ? { ownGot: null, failed: true } : { ownGot: got ?? null, failed: false };
}

/** The frame looked at on the card: the open line's pick, else the first line's. */
const lookedOf = (card: SteelCardView | null) =>
  card?.open?.picked ?? card?.lines[0]?.picked ?? null;

/** The frame a design's steel was chosen as; `null` with none chosen. */
const chosenOf = (document: StudioDocument | null, steel: StudioSteel | null) =>
  steel === null || !steelChosen(document) ? null : cardFrameOf(steel);

/** The Structure step: its view, what the 3D draws, and its acts. The yes is one Undo step. */
export function useSteelStep(input: SteelInput): {
  readonly screen: Omit<SteelScreen, SteelAround>;
  readonly drawn: Omit<SteelDrawn, 'weather' | 'lit' | 'marked'>;
  /**
   * The design's own steel as the maker answered it, its notes, each walkway's count and the kilos
   * raised walkways put on their legs' feet: what the step's lists read.
   */
  readonly own: SteelOwnSaid;
} {
  const { document, here, editable, formats, tied } = input;
  const [state, dispatch] = useReducer(steelStepAfter, STEEL_STEP_START);
  const steel = document?.steel ?? null;
  const cardShown = steelCardShown({ here, editable, document, state });
  const { ahead, wants } = useSteelAhead(input, cardShown);
  const stormSaid = stormSaidOf(input.storm);
  const spans = changeSpansOf(document, state.spans);
  const setOnCard = { spans, takeBack: state.takeBack };
  const { source, makers } = useCardSource({ ...input, ...setOnCard, here: wants.source });
  const offered = useSteelCard({ ...source, cardShown: wants.card, picks: state.picks });
  const offers = useAheadOffers(ahead, offered.offers);
  const owns = useCardOwns({
    ...{ document, offered, picks: offered.picks, scene: input.scene, facts: input.facts },
    ...{ rule: formats.steel.edgeStrip, windKmh: input.windKmh },
  });
  const { lines } = offered;
  const steels = useSteelMade({ ...input, here: wants.made, offers, lines, tries: state.tries });
  const now = steelNowOf(steels, cardShown);
  const making = useSettled(now.waiting || null, MAKING_SAID_MS) === true;

  // Into the step, the view is 3D: the steel has no other.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only as the step is taken in hand
  useEffect(() => {
    if (here && input.view === 'top') input.see('3d');
  }, [here]);
  // An Undo or a Redo ends legs being placed or a leg taken out; a picked part and its sheets stay.
  useDesignWalked(input.latest, document, () => dispatch({ type: 'walked' }));

  const { declined } = state;
  const said = useSameData(steelSaidOf({ here, document, declined, cardShown, now, making }));
  const { own } = steels;
  const shown = { document, steels, said, cardShown, firstIn: now.cardIn };
  const starts = useMemo(() => steelAskStartsOf(formats.steel, null), [formats.steel]);
  // The lightest the card showed: it keeps its tag while the weights it is chosen among are made again.
  const [lightestWas, setLightestWas] = useState<SteelCardView['lightest']>(null);
  const open = openAmongOf(offered.lines, state.line);
  // The spacing, *As now* and *Fewer legs* act on one roof's line alone: every other roof stands as it is.
  const acted = actedLineOf(offered.lines, state.line, state.picks, offered.leads);
  const back = rowsOnLines(lines, state.takeBack);
  const change = changeOf(document, steels, {
    ...{ spans, back, leads: offered.leads, line: open, acted },
  });
  const offeredCard = useSameData(
    cardOf(shown, {
      lightestWas,
      lines: offered.lines,
      ...owns,
      open: state.line,
      windKmh: input.windKmh,
      tied,
      storm: stormSaid,
      starts,
      makers: { ...source.makers, read: makers.read },
      change,
      leadLines: leadLinesOf(document, steels, offered.lines, change),
      repeats: offered.repeats,
      making,
      steelFacts: formats.steel,
    }),
  );
  const lightest = offeredCard?.lightest ?? null;
  useEffect(() => setLightestWas(lightest), [lightest]);
  const turned = useSteelTurn({
    ...{ ground: input.ground, document, card: offeredCard },
    commit: panelsCommitOf(input, 'panels'),
  });
  const { card } = turned;
  const bar = useSameData(here ? barOf(shown) : null);
  const foot = here ? state.foot : null;
  const notes = useSameData(notesShownOf(foot, steels));
  const coming = steels.coming.has(STANDING);
  const noted = { notes: own?.notes.length ?? 0, coming };
  const more = useSameData(foot?.kind === 'more' ? noted : null);
  const hasPanels = (document?.panels?.rows.length ?? 0) > 0;
  const commit = panelsCommitOf(input, 'steel');
  const latest = () => input.latest.current?.present ?? null;
  const { ownGot, failed } = ownAnswerOf(steels, cardShown);
  const flash = useSteelFlash(here, ownGot, steels.fresh, document);
  const walks = useSteelWalks({
    ...{ here, shown: input.shown, editable, foot, dispatch, document, commit, cardShown },
    ...{ facts: input.facts, formats, scene: input.scene, latitude: input.latitude },
    ...{ made: ownGot?.made ?? null, keep: quietWriteOf(input.latest, input.system) },
  });
  const sized = useStepSizes({
    ...{ here, state, dispatch, cardShown, answers: steels.answers, document, editable, commit },
    latest: input.latest,
    loads: walks.loads,
  });
  const { views } = useSteelViews({
    ...{ designId: input.designId, foot, dispatch, document, steels, editable, seaKm: input.seaKm },
    ...{ facts: input.facts, formats, latitude: input.latitude, customer: input.customer },
    commitSteel: commit,
    commitPanels: panelsCommitOf(input, 'panels'),
    walks: walks.counted,
  });
  const roofs = useSteelRoofs({
    ...{ here, state, dispatch, document, latest, editable, source, makers },
    history: input.latest,
    scene: input.scene,
    own: ownGot,
    atRest: here && foot === null && !cardShown && steelChosen(document),
    commitSteel: commit,
    commitPanels: panelsCommitOf(input, 'panels'),
    toStep: input.toStep,
  });
  const legs = useSteelLegs({
    ...{ here, state, dispatch, editable, commit, document, latest: input.latest, formats },
    ...{ facts: input.facts, pin: input.pin, figures: own, answer: ownGot },
  });
  const floorDrawn = useSteelFloorDrawn(here, document, input.scene, foot);
  const hand = useSteelRows({
    ...{ here, state, dispatch, cardShown, answers: steels.answers, document, editable, commit },
    ...{ latest: input.latest, facts: formats.steel, tied, storm: stormSaid, heat: input.heat },
    ...{ walksLater: walks.screen.later, rods: floorDrawn.rods, acted },
  });
  const moves = useStableMoves({
    ...sized.moves,
    ...steelOfferMoves({
      state,
      dispatch,
      commit,
      source: () => source,
      hasSteel: () => steelChosen(latest()),
      asNow: () => card?.change?.lead === 'now',
      yesOpen: () => card?.yesState === 'open',
      cardAlone: () => cardShown && state.foot === null,
      // The first walkway offer stands by itself at the foot: the way back is its *Not now*.
      offerAlone: () =>
        state.foot === null && walks.screen.open !== null ? walks.screen.moves.notNow : null,
      toStep: input.toStep,
      openPlace: (place) => placeOpened(dispatch, place),
    }),
    ...changeSpanMoves(dispatch, steel, open, acted),
    turnRows: turned.turn,
    turnAgain: turned.again,
    weatherAgain: () => {
      if (input.storm?.kind === 'failed') input.storm.retry();
    },
    openOwn: (part: SteelOwnSheet) => dispatch({ type: 'open_own', part }),
  });
  const screen = useSameFields<Omit<SteelScreen, SteelAround>>({
    here,
    ...{ foot, card, bar, more, notes, said, editable, moves },
    // No steel chosen after ×, or steel that could not be made: either waits for a look.
    toCheck: (hasPanels && !steelChosen(document) && declined) || said?.kind === 'failed' ? 1 : 0,
    places: STEEL_PLACES,
    ...{ sizesOn: sized.on, sizes: sized.sizes, number: sized.number, views },
    roofs: roofs.roofs,
    walks: walks.screen,
    legs,
    hand,
    flash,
  });
  const drawn = useSteelStepDrawn({
    ...{ here, shown: input.shown, customer: input.customer, steels, cardShown },
    ...{ walks: walks.drawn, acts: hand.acts },
    ...{ taps: roofs.taps, split: hand.split, document, scene: input.scene, floor: floorDrawn },
    frame: cardShown ? lookedOf(card) : chosenOf(document, steel),
  });
  const read = { answer: ownGot, coming, failed, notes: own?.notes ?? NO_NOTES };
  return { screen, drawn, own: { ...read, walks: walks.counted, loads: walks.loads } };
}
