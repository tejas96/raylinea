'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  type Coordinate,
  type FormatPack,
  type History,
  type MeasurementSystem,
  type RoofScene,
  type StudioDocument,
  type StudioView,
  type StudioWiring,
  WIRING_STEP_START,
  type WiringFoot,
  type WiringStepState,
  wiringStepAfter,
} from '@raylinea/domain';
import { useEffect, useMemo, useReducer, useState } from 'react';
import type { PanelRowShown } from './panel-row-shown';
import { type DesignChange, panelsCommitOf } from './panels-commit';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { PanelGround } from './use-panel-design';
import type { StepsInHand } from './use-step-in-hand';
import { useSupplySave } from './use-supply-save';
import { useWiringChanged } from './use-wiring-changed';
import { useWiringDrawn } from './use-wiring-drawn';
import { useWiringFacts, type WiringFacts } from './use-wiring-facts';
import { useWiringFoot } from './use-wiring-foot';
import { useWiringMove } from './use-wiring-move';
import { offeredWiring, useWiringOffer, type WiringOfferRead } from './use-wiring-offer';
import { useWiringPress } from './use-wiring-press';
import { useWiringShare } from './use-wiring-share';
import { useWiringWorks, type WiringWorks } from './use-wiring-works';
import { handStrings } from './wiring-bar-view';
import type { WiringDrawn } from './wiring-drawn';
import { wiringFootOf } from './wiring-foot-of';
import type { WiringLegs } from './wiring-legs';
import { wiringMoveActs } from './wiring-move-acts';
import type { WiringActs } from './wiring-now';
import { offerViewOf } from './wiring-offer-view';
import { wiringOpenActs } from './wiring-open-acts';
import { AIR_START } from './wiring-parts';
import { backOf, inHandOf, panelsIn, restOf } from './wiring-rest-of';
import type { WiringFootShown, WiringMoves, WiringScreen } from './wiring-screen-view';
import { wiringStepActs } from './wiring-step-acts';
import { freeActs, wiringStringActs } from './wiring-string-acts';
import { wiringThingActs } from './wiring-thing-acts';

export interface WiringInput {
  readonly designId: string;
  readonly formats: FormatPack;
  /** The reader's system, for a length that is typed. */
  readonly units: MeasurementSystem;
  readonly opened: DesignDetail | null;
  readonly document: StudioDocument | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly change: DesignChange;
  readonly setFull: (full: boolean) => void;
  readonly editable: boolean;
  readonly lidarOn: boolean;
  readonly scene: RoofScene;
  readonly pin: Coordinate | null;
  readonly steps: StepsInHand;
  readonly view: StudioView;
  readonly see: (view: StudioView) => void;
  /** What the panels stand on. */
  readonly ground: PanelGround | null;
  /** The legs of the steel, for the cables that go down one; `null` while it is made. */
  readonly legs: WiringLegs | null;
  /** The rows of panels as the scene draws them: a finger finds a panel on them. */
  readonly rows: readonly PanelRowShown[];
  readonly toPanels: () => void;
  /** Another step sent a person here to move an inverter: *Done* leads back to it. */
  readonly leadsBack: boolean;
  readonly comeBack: () => void;
}

/** The steps that show the inverters where they stand: they cast their shade, and a row or a thing may meet one. */
const BOXES_SHOW: ReadonlySet<StepsInHand['step']> = new Set(['objects', 'panels', 'structure']);

/** The offer, or the meter's question before the first one: the one part that stands there by itself. */
function offerFootOf(
  offering: boolean,
  supply: { readonly pending: boolean; readonly failed: boolean },
  from: Parameters<typeof offerViewOf>[0],
): WiringFootShown | null {
  if (!offering) return null;
  const asksMeter = from.phases === null && !from.state.phaseLater && !from.over;
  const { pending, failed } = supply;
  return asksMeter
    ? { kind: 'meter', pending, failed }
    : { kind: 'offer', offer: offerViewOf(from) };
}

/** Into the step, and with a thing in hand, the view is 3D: a wall has no width from above. */
function useWiringIn3d(
  { view, see }: Pick<WiringInput, 'view' | 'see'>,
  here: boolean,
  carries: boolean,
): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: only as the step or a thing is taken in hand
  useEffect(() => {
    if ((here || carries) && view === 'top') see('3d');
  }, [here, carries]);
}

/** The part in hand: over an offer, over the wiring that stands, or none where there is neither. */
function footOf(
  { feet }: WiringStepState,
  offering: boolean,
  wiring: StudioWiring | null,
  editable: boolean,
): WiringFoot | null {
  if (!offering && wiring === null) return null;
  return wiringFootOf(feet, offering ? null : wiring, editable);
}

/** The air on the slider now: the one the strings are cut for, else what a person typed, else its start. */
const airNowOf = ({ air }: WiringFacts, state: WiringStepState) =>
  air.kind === 'known' ? air.air : (state.air ?? AIR_START);

/** A thing at its new place saved; of an offer only the meter moves, and the offer is laid anew from there. */
const savedOf =
  (offering: boolean, { commit, dispatch }: WiringActs) =>
  (wiring: StudioWiring): void => {
    if (!offering) commit((now) => ({ ...now, wiring }));
    else if (wiring.meter !== undefined) dispatch({ type: 'meter', place: wiring.meter });
  };

/** The wiring on the screen: what a finger still changes, the offer looked at, or the design's own. */
function useWiringShown(input: {
  readonly document: StudioDocument | null;
  readonly offering: boolean;
  readonly offer: WiringOfferRead;
  readonly facts: WiringFacts;
  readonly held: StudioWiring | null;
  readonly ground: PanelGround | null;
  readonly legs: WiringLegs | null;
  readonly state: WiringStepState;
}): { readonly settled: StudioWiring | null; readonly works: WiringWorks | null } {
  const { document, offering, offer, facts, held, ground, legs, state } = input;
  const settled = offering ? offeredWiring(offer) : (document?.wiring ?? null);
  const works = useWiringWorks({
    document: offering ? (facts.fewer ?? document) : document,
    wiring: held ?? settled,
    ...{ ground, legs, on: facts.on, supply: facts.supply, rules: facts.rules, tries: state.tries },
  });
  return { settled, works };
}

/** What of the wiring the step in hand shows. */
function shownIn({ steps, document, editable: may, lidarOn }: WiringInput, state: WiringStepState) {
  const here = steps.step === 'wiring';
  const editable = may && !lidarOn;
  const wired = document?.wiring !== undefined;
  /** There is something to see here: the step is in hand, and there are panels to wire. */
  const inHere = here && !lidarOn && (document?.panels?.rows.length ?? 0) > 0;
  const offering = inHere && editable && (state.renewing || (!wired && !state.declined));
  return { here, editable, wired, plain: wired && BOXES_SHOW.has(steps.step), inHere, offering };
}

/**
 * The Wiring step as the studio holds it (`T-M05-006`): a whole wiring offered and taken with one yes, its
 * bar at rest, one part at a time over it, and what the 3D draws. The cables are worked out off the page's
 * thread; a string that a hand changed shows at once.
 */
export function useStudioWiring(input: WiringInput): {
  readonly screen: WiringScreen;
  readonly drawn: WiringDrawn;
} {
  const { designId, opened, document, latest, scene, pin, ground, legs, formats } = input;
  const [state, dispatch] = useReducer(wiringStepAfter, WIRING_STEP_START);
  const [held, setHeld] = useState<StudioWiring | null>(null);
  const { here, editable, wired, plain, inHere, offering } = shownIn(input, state);
  const facts = useWiringFacts({
    ...{ designId, formats, opened, document, scene, pin, here, offering, ground, state, plain },
  });
  const { rules, models } = facts;
  const offer = useWiringOffer({ ground, on: facts.offerOn, models, state });
  const { settled, works } = useWiringShown({
    ...{ document, offering, offer, facts, held, ground, legs, state },
  });
  const foot = inHere ? footOf(state, offering, document?.wiring ?? null, editable) : null;
  const inHand = inHandOf(foot);
  const commit = panelsCommitOf(input, 'wiring');
  const share = useWiringShare({ ground, on: facts.on, document, models, commit });
  const move = useWiringMove({
    ...{ thing: inHand.thing, works, wiring: settled, surfaces: facts.surfaces, ground },
    ...{ on: facts.on, tries: state.tries },
  });
  const supply = useSupplySave(designId, opened);
  const { changed, seen } = useWiringChanged(here, document?.wiring ?? null);
  const over = useWiringFoot({
    ...{ foot, works, facts, ground, state, share, move, supply, stands: !offering },
    ...{ units: input.units, editable },
  });
  useWiringIn3d(input, here, inHand.thing !== null);
  const atFoot =
    over ??
    offerFootOf(offering, supply, {
      ...{ state, over: wired, air: facts.air, models, modelsFailed: facts.modelsFailed },
      ...{ offer, works, phases: facts.supply.phases },
      panels: panelsIn(facts.fewer ?? document),
      off: facts.fewer === null ? 0 : panelsIn(document) - panelsIn(facts.fewer),
    });

  const acts: WiringActs = { latest, state, dispatch, commit, rules };
  const letGo = () => {
    setHeld(null);
    move.letGo();
  };
  const own = freeActs(acts, works?.read.free ?? [], facts.groundUnder);
  const { freeShare, ...steps } = wiringStepActs({
    ...{ acts, document, fewer: facts.fewer, offering, share, supply, foot: atFoot, letGo },
    laid: offer.coming ? null : offeredWiring(offer),
    hand: handStrings(document?.wiring ?? null),
    weatherAgain: facts.weatherAgain,
  });
  const rest = () => {
    letGo();
    dispatch({ type: 'rest' });
    if (input.leadsBack) input.comeBack();
  };
  const moves = useStableMoves<WiringMoves>({
    ...steps,
    ...wiringOpenActs({ works, offering, foot, last: state.last, dispatch }),
    ...wiringStringActs({ ...acts, inHand: inHand.string, place: inHand.place, hold: setHeld }),
    ...wiringThingActs({
      ...{ ...acts, cable: inHand.cable, number: inHand.number, air: facts.airOurs },
      airNow: airNowOf(facts, state),
    }),
    ...wiringMoveActs({
      ...{ thing: inHand.thing, works, surfaces: facts.surfaces, under: move.under, held },
      ...{ letGo: move.letGo, homes: move.homes, hold: setHeld },
      save: savedOf(offering, acts),
    }),
    freePut: (how) => (how === 'more' || how === 'bigger' ? freeShare(how) : own[how]()),
    ...{ toPanels: input.toPanels, seen, rest },
    back: () => {
      const way = backOf(state, foot, input.leadsBack);
      if (way === 'offer') dispatch({ type: 'offer_closed' });
      else if (way === 'rest') rest();
      else if (way === 'close') steps.close();
      return way !== null;
    },
  });
  const drawn = useWiringDrawn({
    ...{ here, offering, works, foot, surfaces: facts.surfaces, move, editable, document },
    ...{ fewer: facts.fewer, pits: rules.facts.earth.pits },
  });
  const press = useWiringPress({
    ...{ rows: input.rows, drawn, foot: atFoot, moves, document, scene, hold: setHeld },
  });
  const screen = useSameFields<WiringScreen>({
    ...{
      here,
      editable,
      panels: panelsIn(document),
      foot: atFoot,
      footOpen: atFoot !== null,
      moves,
      press,
    },
    ...restOf(
      { here, wired, offering, editable, works, panels: panelsIn(document), changed },
      atFoot,
    ),
    leadsBack: input.leadsBack,
  });
  return useMemo(() => ({ screen, drawn }), [screen, drawn]);
}
