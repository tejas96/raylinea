'use client';
import type { StudioWiring, WiringStepState } from '@raylinea/domain';
import type {
  CatalogInverter,
  LayAnswer,
  WiringLaid,
  WiringOffered,
  WiringOn,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { PanelGround } from './use-panel-design';
import { useWiringAsk } from './use-wiring-ask';

/** The wirings the studio offers (`T-M05-006`), and the one a person looks at. */
export interface WiringOfferRead {
  readonly offered: WiringOffered | null;
  /** The one picked, as a yes would save it; `null` while it is worked out, or where none can be. */
  readonly laid: WiringLaid | null;
  /** Why the one picked from the list could not be laid. */
  readonly refused: Extract<LayAnswer, { readonly ok: false }>['why'] | null;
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
  const offers = useWiringAsk('offers', ground, ask, state.tries);
  const { pick } = state;
  // biome-ignore lint/correctness/useExhaustiveDependencies: of the state only what is picked is read
  const own = useMemo(() => pickedAsk(on, state, models ?? []), [on, pick, models]);
  const picked = useWiringAsk('count', ground, own, state.tries);
  const offered = offers.answer;
  const answer = picked.answer?.answer ?? null;
  const looked = pick === 'spare' ? offered?.spare : offered?.best;
  const laid = own === null ? (looked ?? null) : answer?.ok ? answer.laid : null;
  return {
    offered,
    laid,
    refused: own !== null && answer?.ok === false ? answer.why : null,
    coming: offers.coming || picked.coming,
    failed: offers.failed || picked.failed,
  };
}

/** The wiring the offer shows; `null` before the first. */
export const offeredWiring = ({ laid }: WiringOfferRead): StudioWiring | null =>
  laid?.wiring ?? null;
