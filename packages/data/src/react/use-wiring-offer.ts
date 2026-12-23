'use client';
import type {
  CatalogInverter,
  NotLaid,
  OfferPick,
  StudioWiring,
  WiringStepState,
} from '@raylinea/domain';
import {
  type LayAnswer,
  tooBigForOnePhase,
  type WiringLaid,
  type WiringOffered,
  type WiringOn,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { PanelGround } from './use-panel-design';
import { useWiringAsk } from './use-wiring-ask';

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
  readonly failed: boolean;
}

/** The model a person picked, as many times as they asked, and nothing of the wiring before. */
function pickedAsk(
  on: WiringOn | null,
  state: WiringStepState,
  models: readonly CatalogInverter[],
) {
  const { pick } = state;
  if (on === null || typeof pick === 'string') return null;
  const model = models.find(({ key }) => key === pick.key);
  if (model === undefined) return null;
  const { key: _key, ...facts } = model;
  const boxes = Array.from({ length: pick.count }, () => ({ model: 0, setBy: 'person' as const }));
  return { ...on, models: [facts], boxes, stays: [], sizes: [], keep: true };
}

/** Why the inverter picked cannot be laid, where a person can put that right. */
type PickRefusal = Extract<NotLaid, 'no_place' | 'full'>;
const isSaid = (why: NotLaid): why is PickRefusal => why === 'no_place' || why === 'full';

const ONE_PHASE: WiringOffered = {
  ...{ best: null, spare: null, phases: 1 },
  none: { why: 'one_phase', least: 0, oneWay: false, near: [] },
};

/** The offer a person looks at: the one they picked, as long as it can be laid, else the studio's own. */
function lookedAt(
  pick: OfferPick,
  /** What the one picked came to; `null` while it is worked out, or where none is. */
  answer: LayAnswer | null,
  offered: WiringOffered | null,
): Pick<WiringOfferRead, 'laid' | 'pick' | 'refused'> {
  if (typeof pick === 'string') return { laid: offered?.[pick] ?? null, pick, refused: null };
  if (answer === null) return { laid: null, pick, refused: null };
  if (answer.ok) return { laid: answer.laid, pick, refused: null };
  if (isSaid(answer.why)) return { laid: null, pick, refused: answer.why };
  // One picked for other panels than those that stand now is not looked at any more.
  return lookedAt('best', null, offered);
}

export function useWiringOffer(input: {
  readonly ground: PanelGround | null;
  /** What the offer is worked out on; `null` while none is asked. */
  readonly on: WiringOn | null;
  readonly models: readonly CatalogInverter[] | null;
  readonly state: WiringStepState;
}): WiringOfferRead {
  const { ground, on, models, state } = input;
  const ask = useMemo(
    () => (on === null || models === null ? null : { ...on, models }),
    [on, models],
  );
  // No strings are made for a meter that must change first: the question comes at once.
  const small = useMemo(() => ask !== null && tooBigForOnePhase(ask, ask.models), [ask]);
  const offers = useWiringAsk('offers', ground, small ? null : ask, state.tries);
  const { pick } = state;
  // biome-ignore lint/correctness/useExhaustiveDependencies: of the state only what is picked is read
  const own = useMemo(() => pickedAsk(on, state, models ?? []), [on, pick, models]);
  const picked = useWiringAsk('count', ground, own, state.tries);
  const offered = small ? ONE_PHASE : offers.answer;
  // One that is not in the catalog any more is asked of nobody.
  const looked =
    own === null && typeof pick === 'object'
      ? lookedAt('best', null, offered)
      : lookedAt(pick, picked.answer?.answer ?? null, offered);
  return {
    ...{ offered, ...looked },
    coming: offers.coming || picked.coming,
    failed: offers.failed || picked.failed,
  };
}

/** The wiring the offer shows; `null` before the first. */
export const offeredWiring = ({ laid }: WiringOfferRead): StudioWiring | null =>
  laid?.wiring ?? null;
