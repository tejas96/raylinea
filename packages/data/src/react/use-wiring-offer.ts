'use client';
import {
  type CatalogInverter,
  type NotLaid,
  type OfferPick,
  runsAlone,
  type StudioWiring,
  type WiringStepState,
} from '@raylinea/domain';
import {
  type LayAnswer,
  tooBigForOnePhase,
  type WiringLaid,
  type WiringOffered,
  type WiringOn,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { InverterOffered } from './inverter-kind-of';
import type { PanelGround } from './use-panel-design';
import { useWiringAsk } from './use-wiring-ask';
import { useWiringBatteries } from './use-wiring-catalog';

/** The wirings the studio offers (`T-M05-006`), and the one a person looks at. */
export interface WiringOfferRead {
  readonly offered: WiringOffered | null;
  /** The one picked, as a yes would save it; `null` while it is worked out, or where none can be. */
  readonly laid: WiringLaid | null;
  /** The one looked at: what a person picked, else the studio's own. */
  readonly pick: OfferPick;
  /** Why the one picked from the list could not be laid. */
  readonly refused: PickRefusal | null;
  readonly coming: boolean;
  /** The heights and the sun around the house are still read: no string is made before them. */
  readonly heights: boolean;
  readonly failed: boolean;
}

/** The model a person picked, as many times as they asked, and nothing of the wiring before. */
function pickedAsk(on: WiringOn | null, count: number, model: CatalogInverter | null) {
  if (on === null || model === null || model.spec.kind !== 'inverter') return null;
  const { key: _key, ...facts } = model;
  const boxes = Array.from({ length: count }, () => ({ model: 0, setBy: 'person' as const }));
  return { ...on, models: [facts], boxes, stays: [], sizes: [], keep: true };
}

/** Of a house that no line comes to only inverters are offered that run it with a battery of the catalog. */
export function useOfferedModels(
  models: readonly InverterOffered[] | null,
  offGrid: boolean,
  phases: 1 | 3,
): {
  readonly models: readonly InverterOffered[] | null;
  /** Reads the batteries once more, after that failed. */
  readonly again: (() => void) | null;
} {
  const read = useWiringBatteries(offGrid);
  const batteries = read.kind === 'ready' ? read.value : null;
  const offered = useMemo(() => {
    if (!offGrid || models === null) return models;
    return batteries && models.filter((model) => runsAlone(model, batteries, phases));
  }, [models, offGrid, phases, batteries]);
  return { models: offered, again: offGrid && read.kind === 'failed' ? read.retry : null };
}

/** Why the inverter picked cannot be laid, where a person can put that right. */
type PickRefusal = Extract<NotLaid, 'no_place' | 'full'>;
const isSaid = (why: NotLaid): why is PickRefusal => why === 'no_place' || why === 'full';

const ONE_PHASE: WiringOffered = {
  ...{ best: null, spare: null, phases: 1 },
  none: { why: 'one_phase', least: 0, oneWay: false, near: [], small: null },
};

/** The offer a person looks at: the one they picked, as long as it can be laid, else the studio's own. */
function lookedAt(
  pick: OfferPick,
  /** What the one picked came to; `null` while it is worked out, or where none is. */
  answer: LayAnswer | null,
  offered: WiringOffered | null,
): Pick<WiringOfferRead, 'laid' | 'pick' | 'refused'> {
  if (pick === 'spare') return { laid: offered?.spare ?? null, pick, refused: null };
  // With too few panels for a string the small ones are what the studio offers.
  const best = offered?.best ?? offered?.none?.small ?? null;
  if (pick === 'best') return { laid: best, pick, refused: null };
  if (answer === null) return { laid: null, pick, refused: null };
  if (answer.ok) return { laid: answer.laid, pick, refused: null };
  if (isSaid(answer.why)) return { laid: null, pick, refused: answer.why };
  // One picked for other panels than those that stand now is not looked at any more.
  return lookedAt('best', null, offered);
}

/** One picked in the list that the studio offers too is that offer: it never stands beside itself. */
function offeredPick(pick: OfferPick, offered: WiringOffered | null): OfferPick {
  if (typeof pick === 'string' || offered === null) return pick;
  const { best, spare, none } = offered;
  const isIt = (one: { readonly key: string; readonly count: number } | null) =>
    one !== null && one.key === pick.key && one.count === pick.count;
  if (isIt(best) || none?.small?.key === pick.key) return 'best';
  return isIt(spare) ? 'spare' : pick;
}

interface OfferInput {
  readonly ground: PanelGround | null;
  /** What the offer is worked out on; `null` while none is asked. */
  readonly on: WiringOn | null;
  readonly models: readonly CatalogInverter[] | null;
  readonly state: WiringStepState;
}

export function useWiringOffer(input: OfferInput): WiringOfferRead {
  const { ground, on, models, state } = input;
  const ask = useMemo(
    () => (on === null || models === null ? null : { ...on, models }),
    [on, models],
  );
  // No strings are made for a meter that must change first: the question comes at once.
  const tooBig = useMemo(() => ask !== null && tooBigForOnePhase(ask, ask.models), [ask]);
  const offers = useWiringAsk('offers', ground, tooBig ? null : ask, state.tries);
  const offered = tooBig ? ONE_PHASE : offers.answer;
  const wanted = offeredPick(state.pick, offered);
  const picked = usePickedWiring(input, wanted);
  // One that is not in the catalog any more is asked of nobody.
  const pick = picked.asked || typeof wanted === 'string' ? wanted : 'best';
  return {
    ...{ offered, ...lookedAt(pick, picked.answer, offered) },
    coming: offers.coming || picked.coming,
    heights: ground === null,
    failed: offers.failed || picked.failed,
  };
}

/** The wiring with the inverter a person picked in the list, in place of the offered one. */
function usePickedWiring({ ground, on, models, state }: OfferInput, pick: OfferPick) {
  const model = useMemo(
    () => (typeof pick === 'string' ? null : (models?.find(({ key }) => key === pick.key) ?? null)),
    [pick, models],
  );
  const count = typeof pick === 'string' ? 0 : pick.count;
  const own = useMemo(() => pickedAsk(on, count, model), [on, count, model]);
  const picked = useWiringAsk('count', ground, own, state.tries);
  // Small ones have no inverter to count: they are laid on lines.
  const small = useMemo(
    () =>
      on === null || model === null || own !== null ? null : { ...on, model, freeOnly: false },
    [on, model, own],
  );
  const lines = useWiringAsk('lines', ground, small, state.tries);
  return {
    asked: own !== null || small !== null,
    answer: own === null ? lines.answer : (picked.answer?.answer ?? null),
    coming: picked.coming || lines.coming,
    failed: picked.failed || lines.failed,
  };
}

/** The wiring the offer shows; `null` before the first. */
export const offeredWiring = ({ laid }: WiringOfferRead): StudioWiring | null =>
  laid?.wiring ?? null;
