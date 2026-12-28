'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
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
import { useMemo, useReducer, useState } from 'react';
import type { WiringSaid } from './approval-lines';
import type { PanelRowShown } from './panel-row-shown';
import { type DesignChange, panelsCommitOf } from './panels-commit';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StepRead } from './step-read';
import type { PanelGround } from './use-panel-design';
import type { PanelSuns } from './use-panel-suns';
import type { StepsInHand } from './use-step-in-hand';
import { useSupplySave } from './use-supply-save';
import { useWiringChanged } from './use-wiring-changed';
import { useWiringDrawn } from './use-wiring-drawn';
import { useWiringFacts, type WiringFacts } from './use-wiring-facts';
import { useWiringFoot } from './use-wiring-foot';
import { useWiringIn3d } from './use-wiring-in-3d';
import { useWiringLooked } from './use-wiring-looked';
import { useWiringMove } from './use-wiring-move';
import { useWiringNews } from './use-wiring-news';
import { useWiringPart } from './use-wiring-optimisers';
import { useWiringPress } from './use-wiring-press';
import { useWiringSaid } from './use-wiring-said';
import { useWiringShare, type WiringShare } from './use-wiring-share';
import { wiringBatteryActs } from './wiring-battery-acts';
import { aloneViewOf } from './wiring-battery-view';
import { type WiringCounted, wiringReadFor } from './wiring-counted';
import type { WiringDrawn } from './wiring-drawn';
import { wiringFootOf } from './wiring-foot-of';
import type { WiringLegs } from './wiring-legs';
import { savedOf, wiringMoveActs } from './wiring-move-acts';
import type { WiringActs } from './wiring-now';
import { offerFootOf } from './wiring-offer-foot';
import { useOwnGoing } from './wiring-offer-own';
import { wiringOpenActs } from './wiring-open-acts';
import { AIR_START } from './wiring-parts';
import { backOf, inHandOf, panelsIn, restOf } from './wiring-rest-of';
import type { WiringMoves, WiringScreen } from './wiring-screen-view';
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
  /** A change is held for a question: what it shows may still be taken back. */
  readonly asking: boolean;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly change: DesignChange;
  readonly setFull: (full: boolean) => void;
  readonly editable: boolean;
  readonly lidarOn: boolean;
  readonly scene: RoofScene;
  readonly steps: StepsInHand;
  readonly view: StudioView;
  readonly see: (view: StudioView) => void;
  /** What the panels stand on. */
  readonly ground: PanelGround | null;
  readonly suns: PanelSuns;
  /** The legs of the steel, for the cables that go down one; `null` while it is made. */
  readonly legs: WiringLegs | null;
  /** The rows of panels as the scene draws them: a finger finds a panel on them. */
  readonly rows: readonly PanelRowShown[];
  /** The steps where a person makes what the wiring misses. */
  readonly leads: Pick<WiringMoves, 'toRoof' | 'toPanels'>;
  /** Another step sent a person here to move an inverter: *Done* leads back to it. */
  readonly leadsBack: boolean;
  /** The Result step asks what there is to check: a person there may sign. */
  readonly signing: boolean;
  readonly comeBack: () => void;
}

/** The steps that show the inverters and batteries where they stand: they cast their shade, and a row or a thing may meet one. */
const BOXES_SHOW: ReadonlySet<StepsInHand['step']> = new Set([
  'objects',
  'panels',
  'structure',
  'result',
]);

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

/** What the last press for a new share came to, where it changed nothing. */
const notSharedOf = ({ last }: WiringShare): WiringScreen['notShared'] => {
  if (last === null || typeof last === 'string') return last;
  return last.answer.ok ? null : 'refused';
};

/** What of the wiring the step in hand shows. */
function shownIn(
  { steps, document, editable: may, lidarOn, signing }: WiringInput,
  state: WiringStepState,
  /** Panels laid anew left no string of the one that stands: it is offered as the first one was. */
  bare: boolean,
) {
  const here = steps.step === 'wiring';
  const editable = may && !lidarOn;
  const wired = document?.wiring !== undefined;
  const panelled = (document?.panels?.rows.length ?? 0) > 0;
  /** The step is in hand, and there are panels to wire: with none its parts open nothing. */
  const wires = here && panelled;
  const inHere = wires && !lidarOn;
  const offering = inHere && editable && (state.renewing || ((!wired || bare) && !state.declined));
  const plain = wired && BOXES_SHOW.has(steps.step);
  const shown = wired && steps.step === 'result';
  /** With no panels Wiring and Result show the bare house: a case on its wall wires nothing. */
  const bareHouse = !panelled && (here || steps.step === 'result');
  const signed = shown && signing;
  return { here, editable, wired, plain, shown, signed, wires, inHere, offering, bareHouse };
}

/**
 * The Wiring step as the studio holds it: a whole wiring offered and taken with one yes, its
 * bar at rest, one part at a time over it, and what the 3D draws. The cables are worked out off the page's
 * thread; a string that a hand changed shows at once.
 */
export function useStudioWiring(input: WiringInput): {
  readonly screen: WiringScreen;
  readonly drawn: WiringDrawn;
  /** The wiring that stands, for the Result step. */
  readonly read: StepRead<WiringCounted>;
  /** What an engineer checks of it before a sign; `null` while nobody there may sign, or it is worked out. */
  readonly signs: WiringSaid | null;
} {
  const { designId, opened, document, latest, scene, ground, legs, formats } = input;
  const [state, dispatch] = useReducer(wiringStepAfter, WIRING_STEP_START);
  const [held, setHeld] = useState<StudioWiring | null>(null);
  const { changed, bare, seen } = useWiringChanged(
    input.steps.step === 'wiring',
    document?.wiring ?? null,
    input.asking,
  );
  const at = shownIn(input, state, bare);
  const { here, editable, wired, shown, wires, inHere, offering } = at;
  const facts = useWiringFacts({
    ...{ designId, formats, opened, document, scene, here, offering, state, shown },
    ...{ suns: input.suns, plain: at.plain },
  });
  const { rules } = facts;
  const foot = inHere ? footOf(state, offering, document?.wiring ?? null, editable) : null;
  const looked = useWiringLooked({
    ...{ document, offering, facts, foot, held, ground, legs, state },
  });
  const { models, modelsAgain, offer, laid, battery, settled, works, alone } = looked;
  const part = useWiringPart({ foot, works, document, shades: facts.shades, rules });
  const inHand = inHandOf(foot);
  const commit = panelsCommitOf(input, 'wiring');
  const share = useWiringShare({
    ...{ ground, on: facts.shareOn, latest, wiring: document?.wiring, models, commit },
  });
  const move = useWiringMove({
    ...{ thing: inHand.thing, works, wiring: settled, surfaces: facts.surfaces, ground },
    ...{ on: facts.on, tries: state.tries, offering },
  });
  const supply = useSupplySave(designId, opened, () => dispatch({ type: 'supply_told' }));
  const news = useWiringNews({
    ...{ here, editable, wiring: document?.wiring ?? null, air: facts.airOurs, models, commit },
  });
  const over = useWiringFoot({
    ...{ foot, works, facts, models, ground, legs, state, share, move, supply, stands: !offering },
    ...{ units: input.units, editable, dragged: held !== null, battery, part },
  });
  useWiringIn3d(input, inHand.thing !== null);
  const own = useOwnGoing(document, facts.fewer);
  const atFoot =
    over ??
    offerFootOf(offering, supply, {
      ...{ state, over: wired, bare, air: facts.air, models, modelsFailed: modelsAgain !== null },
      ...{ offer, works, phases: facts.supply.phases },
      onePhaseMostKw: rules?.facts.supply.onePhaseUnderKw ?? null,
      ...{ offGrid: facts.offGrid, alone: alone ? aloneViewOf(battery) : null },
      panels: panelsIn(facts.fewer ?? document),
      off: facts.fewer === null ? 0 : panelsIn(document) - panelsIn(facts.fewer),
      own: own.goes,
    });

  const acts: WiringActs = {
    ...{ latest, state, dispatch, commit, rules },
    phases: facts.supply.phases,
  };
  const letGo = () => {
    setHeld(null);
    move.letGo();
  };
  const free = freeActs(acts, works?.read.free ?? [], facts.groundUnder);
  const { freeShare, ...steps } = wiringStepActs({
    ...{ acts, document, fewer: facts.fewer, given: own.given, offering, share, supply, part },
    ...{ foot: atFoot, top: foot, letGo, works },
    laid,
    again: [facts.weatherAgain, modelsAgain, battery.again, part.again],
  });
  const rest = () => {
    letGo();
    for (const each of [share, supply]) each.forget();
    dispatch({ type: 'rest' });
    if (input.leadsBack) input.comeBack();
  };
  const { string, place } = inHand;
  const strings = wiringStringActs({ ...acts, inHand: string, place, hold: setHeld });
  const moves = useStableMoves<WiringMoves>({
    ...steps,
    ...wiringOpenActs({
      ...{ works, offering, editable, foot, last: state.last, dispatch },
      take: strings.take,
      listed: state.feet.some(({ kind }) => kind === 'strings' || kind === 'checks'),
    }),
    ...strings,
    ...wiringThingActs({
      ...{ ...acts, cable: inHand.cable, number: inHand.number, air: facts.airOurs },
      airNow: airNowOf(facts, state),
    }),
    ...wiringMoveActs({
      ...{ thing: inHand.thing, works, surfaces: facts.surfaces, under: move.under, held },
      ...{
        letGo: move.letGo,
        stood: move.stood,
        homeOf: move.homeOf,
        homes: move.homes,
        hold: setHeld,
      },
      opened: move.opened,
      layAnew: move.anew ? () => dispatch({ type: 'meter', place: null }) : null,
      save: savedOf(offering, works?.wiring ?? null, acts),
      now: () => (offering ? undefined : acts.latest.current?.present.wiring),
    }),
    ...wiringBatteryActs({ ...acts, document, offering, foot, read: battery }),
    freePut: (how) =>
      how === 'more' || how === 'bigger' || how === 'small' ? freeShare(how) : free[how](),
    ...{ ...input.leads, seen, useNews: news.use, passNews: news.pass, rest },
    back: () => {
      const way = backOf(state, foot, atFoot, input.leadsBack);
      if (way === 'offer') dispatch({ type: 'offer_closed' });
      else if (way === 'rest') rest();
      else if (way === 'close') steps.close();
      return way !== null;
    },
  });
  const drawn = useWiringDrawn({
    shades: facts.shades,
    ...{ here: wires, shown, offering, foot, works: at.bareHouse ? null : works },
    ...{ move, editable, document, surfaces: facts.surfaces },
    fewer: facts.fewer,
    tooFew: offering && offer.offered?.none?.why === 'too_few',
  });
  const press = useWiringPress({
    ...{ rows: input.rows, drawn, foot: atFoot, moves, document, scene, hold: setHeld },
  });
  const screen = useSameFields<WiringScreen>({
    ...{ here, editable, panels: panelsIn(document), foot: atFoot },
    ...{ footOpen: atFoot !== null, moves, press },
    ...restOf(
      {
        ...{ here, wired, offering, editable, works, panels: panelsIn(document) },
        ...{ changed, news: news.news, won: state.won },
      },
      atFoot,
    ),
    ...{ leadsBack: input.leadsBack, notShared: notSharedOf(share) },
  });
  const { retry } = moves;
  const { facts: market } = rules;
  const read = useMemo(
    () => wiringReadFor(shown ? works : null, wired, market, retry),
    [shown, works, wired, market, retry],
  );
  const signs = useWiringSaid(at.signed ? works : null, facts, retry);
  return useMemo(() => ({ screen, drawn, read, signs }), [screen, drawn, read, signs]);
}
