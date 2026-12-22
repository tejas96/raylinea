'use client';
import {
  type BoxId,
  type BoxPlaceRead,
  type StudioDocument,
  type StudioWiring,
  type WiringCables,
  type WiringFault,
  type WiringRead,
  type WiringRules,
  type WiringSupply,
  type WiringWorked,
  wiringFaultsOf,
  wiringReadOf,
  wiringWorkedOf,
} from '@raylinea/domain';
import type { WiringOn } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { PanelGround } from './use-panel-design';
import { useWiringAsk } from './use-wiring-ask';
import type { WiringLegs } from './wiring-legs';

/** The wiring on the screen — the one that stands, or the one offered — with all that is worked out of it. */
export interface WiringWorks {
  /** The design with this wiring on it. */
  readonly document: StudioDocument;
  readonly wiring: StudioWiring;
  readonly read: WiringRead;
  /** The ways of its cables; `null` until they are first worked out. */
  readonly cables: WiringCables | null;
  readonly worked: WiringWorked | null;
  readonly places: ReadonlyMap<BoxId, BoxPlaceRead>;
  readonly faults: readonly WiringFault[];
  /** The cables of this very wiring are still worked out: a metre on the screen is the one before. */
  readonly coming: boolean;
  /** Its cables could not be worked out. */
  readonly failed: boolean;
}

const NO_PLACES: ReadonlyMap<BoxId, BoxPlaceRead> = new Map();

export function useWiringWorks(input: {
  readonly document: StudioDocument | null;
  readonly wiring: StudioWiring | null;
  readonly ground: PanelGround | null;
  /** What every ask reads; `null` while the step is not in hand. */
  readonly on: WiringOn | null;
  /** `null` while the steel is still made: a cable waits for the leg it goes down. */
  readonly legs: WiringLegs | null;
  readonly supply: WiringSupply;
  readonly rules: WiringRules;
  readonly tries: number;
}): WiringWorks | null {
  const { document, wiring, ground, on, legs, supply, rules, tries } = input;
  const shown = useMemo(
    () => (document === null || wiring === null ? null : { ...document, wiring }),
    [document, wiring],
  );
  const read = useMemo(
    () => (shown === null ? null : wiringReadOf(shown, shown.wiring, rules)),
    [shown, rules],
  );
  const ask = useMemo(
    () => (on === null || wiring === null || legs === null ? null : { ...on, wiring, legs }),
    [on, wiring, legs],
  );
  const { answer, coming: asked, failed } = useWiringAsk('cables', ground, ask, tries);
  const coming = asked || (on !== null && legs === null);
  const cables = answer?.cables ?? null;
  const worked = useMemo(
    () =>
      shown === null || read === null || cables === null
        ? null
        : wiringWorkedOf(shown, shown.wiring, read, cables, rules),
    [shown, read, cables, rules],
  );
  const places = answer?.places ?? NO_PLACES;
  const faults = useMemo(() => {
    if (shown === null || read === null) return [];
    const lost = coming ? [] : (cables?.lost ?? []);
    const own = { document: shown, wiring: shown.wiring };
    return wiringFaultsOf({ ...own, read, worked, places, lost, supply, rules });
  }, [shown, read, cables, worked, places, coming, supply, rules]);
  return useMemo(
    () =>
      shown === null || read === null
        ? null
        : {
            ...{ document: shown, wiring: shown.wiring, read, cables, worked, places, faults },
            ...{ coming, failed },
          },
    [shown, read, cables, worked, places, faults, coming, failed],
  );
}
