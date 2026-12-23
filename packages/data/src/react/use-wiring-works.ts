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
  wiringReadCarried,
  wiringReadOf,
  wiringWorkedOf,
} from '@raylinea/domain';
import type { WiringOn } from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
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
  /** The place of each battery, by what it joins. */
  readonly batteries: ReadonlyMap<BoxId | 'ac', BoxPlaceRead>;
  readonly faults: readonly WiringFault[];
  /** The cables of this very wiring are still worked out: a metre on the screen is the one before. */
  readonly coming: boolean;
  /** Its cables could not be worked out. */
  readonly failed: boolean;
}

const NO_PLACES: ReadonlyMap<BoxId, BoxPlaceRead> = new Map();
const NO_BATTERIES: ReadonlyMap<BoxId | 'ac', BoxPlaceRead> = new Map();

/** The wiring as a person reads it: the one a finger still changes is read beside the one that stands. */
function useWiringRead(
  {
    document,
    wiring: stands,
    rules,
  }: Pick<Parameters<typeof useWiringWorks>[0], 'document' | 'wiring' | 'rules'>,
  shown: StudioWiring | null,
): WiringRead | null {
  const read = useMemo(
    () => (document === null || stands === null ? null : wiringReadOf(document, stands, rules)),
    [document, stands, rules],
  );
  return useMemo(() => {
    if (document === null || shown === null || shown === stands) return read;
    const carried =
      read === null || stands === null ? null : wiringReadCarried(read, stands, shown);
    return carried ?? wiringReadOf(document, shown, rules);
  }, [document, stands, shown, rules, read]);
}

export function useWiringWorks(input: {
  readonly document: StudioDocument | null;
  readonly wiring: StudioWiring | null;
  /** That wiring while a finger still changes it. */
  readonly held: StudioWiring | null;
  readonly ground: PanelGround | null;
  /** What every ask reads; `null` while the step is not in hand. */
  readonly on: WiringOn | null;
  /** `null` while the steel is still made: a cable waits for the leg it goes down. */
  readonly legs: WiringLegs | null;
  readonly supply: WiringSupply;
  /** The panels in shade for much of the day, each with the share of its sun it keeps. */
  readonly shades: ReadonlyMap<string, number>;
  readonly rules: WiringRules;
  readonly tries: number;
}): WiringWorks | null {
  const { document, ground, on, legs, supply, shades, rules, tries } = input;
  const wiring = input.held ?? input.wiring;
  const shown = useMemo(
    () => (document === null || wiring === null ? null : { ...document, wiring }),
    [document, wiring],
  );
  const read = useWiringRead(input, wiring);
  const made = useMemo(
    () => (on === null || wiring === null || legs === null ? null : { ...on, wiring, legs }),
    [on, wiring, legs],
  );
  // While the steel is made again the cables stand as they were worked out last.
  const [last, setLast] = useState(made);
  if (made !== last && (made !== null || on === null)) setLast(made);
  const ask = made ?? (on === null || wiring === null ? null : last);
  const { answer, coming: asked, failed } = useWiringAsk('cables', ground, ask, tries);
  const coming = asked || (on !== null && legs === null);
  const cables = answer?.cables ?? null;
  const worked = useMemo(
    () =>
      shown === null || read === null || cables === null
        ? null
        : wiringWorkedOf(shown, shown.wiring, read, cables, rules, supply.phases),
    [shown, read, cables, rules, supply.phases],
  );
  const places = answer?.places ?? NO_PLACES;
  const batteries = answer?.batteries ?? NO_BATTERIES;
  const faults = useMemo(() => {
    if (shown === null || read === null) return [];
    const own = shown.wiring;
    const told = own.grid === 'none' ? undefined : (own.joins ?? own.meter);
    return wiringFaultsOf({
      ...{ document: shown, wiring: own, read, worked, places, batteries, supply },
      ...{ dark: shades, rules },
      lost: coming ? null : cables,
      meterGone: !coming && told !== undefined && cables !== null && cables.stands.meter === null,
    });
  }, [shown, read, cables, worked, places, batteries, coming, supply, shades, rules]);
  return useMemo(
    () =>
      shown === null || read === null
        ? null
        : {
            ...{ document: shown, wiring: shown.wiring, read, cables, worked, places, batteries },
            ...{ faults, coming, failed },
          },
    [shown, read, cables, worked, places, batteries, faults, coming, failed],
  );
}
