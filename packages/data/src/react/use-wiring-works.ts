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
  /** What follows from them; `null` too while they are of another plan. */
  readonly worked: WiringWorked | null;
  readonly places: ReadonlyMap<BoxId, BoxPlaceRead>;
  /** The place of each battery, by what it joins. */
  readonly batteries: ReadonlyMap<BoxId | 'ac', BoxPlaceRead>;
  readonly faults: readonly WiringFault[];
  /** The cables of this very wiring are still worked out: a metre on the screen is the one before. */
  readonly coming: boolean;
  /** Those cables are of another plan, as after an Undo: they stay drawn, and nothing is worked out of them. */
  readonly older: boolean;
  /** Its cables could not be worked out. */
  readonly failed: boolean;
}

const NO_PLACES: ReadonlyMap<BoxId, BoxPlaceRead> = new Map();
const NO_BATTERIES: ReadonlyMap<BoxId | 'ac', BoxPlaceRead> = new Map();

/**
 * The same inverters of the same models, and the same strings on the same inputs, wherever they stand and
 * however long they are. An Undo gives numbers out again, so the numbers alone do not tell.
 */
function sameThings(one: StudioWiring, other: StudioWiring): boolean {
  if (one === other) return true;
  const called = ({ boxes, strings }: StudioWiring) => [
    ...boxes.map(({ id, model }) => `${id}|${model}`),
    ...strings.map(({ id, to }) => `${id}|${JSON.stringify(to)}`),
  ];
  const [some, more] = [called(one), called(other)];
  return some.length === more.length && some.every((name, i) => name === more[i]);
}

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
    () => (on === null || wiring === null || legs === null ? null : { ...on, wiring, ...legs }),
    [on, wiring, legs],
  );
  // While the steel is made again the cables stand as they were worked out last.
  const [last, setLast] = useState(made);
  if (made !== last && (made !== null || on === null)) setLast(made);
  const ask = made ?? (on === null || wiring === null ? null : last);
  const { answer, of, coming: asked, failed } = useWiringAsk('cables', ground, ask, tries);
  const coming = asked || (on !== null && legs === null);
  const cables = answer?.cables ?? null;
  const older = useMemo(
    () => of !== null && wiring !== null && !sameThings(of.wiring, wiring),
    [of, wiring],
  );
  const known = older ? null : answer;
  const ways = known?.cables ?? null;
  const worked = useMemo(
    () =>
      shown === null || read === null || ways === null
        ? null
        : wiringWorkedOf(shown, shown.wiring, read, ways, rules),
    [shown, read, ways, rules],
  );
  const places = known?.places ?? NO_PLACES;
  const batteries = known?.batteries ?? NO_BATTERIES;
  const faults = useMemo(() => {
    if (shown === null || read === null) return [];
    const own = shown.wiring;
    const told = own.grid === 'none' ? undefined : (own.joins ?? own.meter);
    return wiringFaultsOf({
      ...{ document: shown, wiring: own, read, worked, places, batteries, supply },
      ...{ dark: shades, rules },
      lost: coming ? null : ways,
      meterGone: !coming && told !== undefined && ways !== null && ways.stands.meter === null,
    });
  }, [shown, read, ways, worked, places, batteries, coming, supply, shades, rules]);
  return useMemo(
    () =>
      shown === null || read === null
        ? null
        : {
            ...{ document: shown, wiring: shown.wiring, read, cables, worked, places, batteries },
            ...{ faults, coming, older, failed },
          },
    [shown, read, cables, worked, places, batteries, faults, coming, older, failed],
  );
}
