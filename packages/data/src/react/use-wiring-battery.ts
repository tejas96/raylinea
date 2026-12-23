'use client';
import {
  acKwOf,
  type BatteriesAsk,
  type BatteryOffer,
  type BatteryPick,
  type BoxId,
  batteryChosen,
  batteryNow,
  batteryOffered,
  batteryOffersOf,
  batteryTwice,
  batteryWired,
  type CatalogBattery,
  type ModelLine,
  type StudioWiring,
  type WiredBattery,
  type WirePlace,
  type WiringFoot,
} from '@raylinea/domain';
import type { WiringOn } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { InverterOffered } from './inverter-kind-of';
import type { PanelGround } from './use-panel-design';
import { useWiringAsk } from './use-wiring-ask';
import { useWiringBatteries } from './use-wiring-catalog';
import { handTaken } from './wiring-bar-view';
import { type BatteryRoom, samePick, specOf, standingPick } from './wiring-battery-shown';
import { shareAskOf } from './wiring-share-ask';

/** The batteries of the catalog for one inverter, and the wiring with the one a person looks at. */
export interface WiringBatteryRead {
  readonly batteries: readonly CatalogBattery[] | null;
  /** Each that can be used here, with as few units as it needs; `null` while they are read. */
  readonly offers: readonly BatteryOffer[] | null;
  /** The studio's own two: the first of them, and twice as many units. */
  readonly own: readonly BatteryOffer[];
  /** The one looked at; `null`: none. */
  readonly looked: BatteryOffer | null;
  /** The wiring with it where the studio stands it: nobody said yes yet. */
  readonly draft: StudioWiring | null;
  readonly room: BatteryRoom;
  /** The wiring that it joins: the one that stands, or the one with the inverter it needs. */
  readonly base: StudioWiring | null;
  /** The wiring as it is without what is looked at. */
  readonly stood: StudioWiring | null;
  /** The battery that is there now. */
  readonly has: WiredBattery | null;
  /** The panels cannot go on the inverter that the battery needs. */
  readonly refused: boolean;
  readonly failed: boolean;
  /** Reads the catalog once more, after that failed. */
  readonly again: (() => void) | null;
}

/** What is looked at: a battery for an inverter of the wiring, or for the first one of an offer off the grid. */
export interface BatteryLooked {
  /** `null`: at the AC board of small inverters alone. */
  readonly box: BoxId | null;
  readonly pick: BatteryPick | 'none' | null;
  /** The list and the cards of a power cut offer others; an offer off the grid needs so many hours. */
  readonly leastHours: number;
  /** The inverter that the battery needs takes the place of this one. */
  readonly swaps: boolean;
}

/** The parts that are about a battery. */
export function batteryLookedOf(foot: WiringFoot | null): BatteryLooked | null {
  if (foot?.kind !== 'battery' && foot?.kind !== 'batteries' && foot?.kind !== 'hybrid')
    return null;
  return { box: foot.box, pick: foot.pick, leastHours: 0, swaps: foot.kind === 'hybrid' };
}

/** Where the thing stands that a battery goes beside: its inverter, or what the lines of small ones end at. */
const besideOf = (
  { boxes, joins, meter }: StudioWiring,
  box: BoxId | null,
): WirePlace | undefined =>
  box === null ? (joins ?? meter) : boxes.find(({ id }) => id === box)?.place;

/** The inverters with a port for a battery that take all the panels of the one they stand in for. */
function hybridsOf(
  lines: readonly ModelLine[] | null,
  models: readonly InverterOffered[],
): readonly InverterOffered[] {
  return (lines ?? []).flatMap((line) => {
    if (!('count' in line) || line.count !== 1 || line.left > 0) return [];
    const model = models.find(({ key }) => key === line.key);
    return model?.spec.kind === 'inverter' && model.spec.battery != null ? [model] : [];
  });
}

/** The offer a person looks at: the one pressed, else the one that stands, else the studio's own. */
function lookedAt(
  { pick, swaps }: BatteryLooked,
  ask: BatteriesAsk,
  offers: readonly BatteryOffer[],
  has: WiredBattery | null,
): BatteryOffer | null {
  if (pick === 'none') return null;
  const stands = has === null ? null : standingPick(has);
  // Nobody pressed yet: the one that stands is looked at, else the studio's own.
  const at = pick ?? stands;
  if (at === null) return offers[0] ?? null;
  const needs = offers.find(({ key }) => key === at.key)?.hybrid ?? null;
  // One that stands and works stays as it is, with its own place.
  if (stands !== null && needs === null && !swaps && samePick(at, stands)) return null;
  const battery = ask.batteries.find(({ key }) => key === at.key);
  if (battery === undefined) return null;
  const hybrid = needs === null ? null : ask.hybrids.find(({ key }) => key === needs);
  return batteryOffered(battery, at.count, hybrid ?? null, ask);
}

interface AskedOn {
  readonly on: WiringOn | null;
  readonly ground: PanelGround | null;
  readonly tries: number;
}

/** The wiring with the inverter that a battery needs in the place of the one there; `null` while none is asked. */
function useHybridSwap({
  hybrid,
  box,
  wiring,
  on,
  ground,
  models,
  tries,
}: AskedOn & {
  readonly hybrid: string | null;
  readonly box: BoxId | null;
  readonly wiring: StudioWiring | null;
  readonly models: readonly InverterOffered[] | null;
}) {
  const ask = useMemo(() => {
    if (hybrid === null || box === null || on === null || wiring === null) return null;
    const one = wiring.boxes.length > 1 ? box : null;
    const then = { to: 'model', key: hybrid, count: 1, one } as const;
    return shareAskOf(on, wiring, then, handTaken(wiring, then), models ?? []);
  }, [hybrid, box, on, wiring, models]);
  const { answer, coming, failed } = useWiringAsk('count', ground, ask, tries);
  // The answer before this one is of another inverter.
  const laid = coming || failed ? null : (answer?.answer ?? null);
  return {
    wiring: laid?.ok ? laid.laid.wiring : null,
    refused: laid !== null && !laid.ok,
    failed,
  };
}

/** The wiring with a battery where the studio itself would stand it. */
function useBatteryHome({
  battery,
  count,
  base,
  box,
  phases,
  on,
  ground,
  tries,
}: AskedOn & {
  readonly battery: CatalogBattery | null;
  readonly count: number;
  readonly base: StudioWiring | null;
  readonly box: BoxId | null;
  readonly phases: 1 | 3;
}): { readonly draft: StudioWiring | null; readonly room: BatteryRoom; readonly failed: boolean } {
  const placed = useMemo(() => {
    if (battery === null || base === null) return null;
    const stands = besideOf(base, box);
    if (stands === undefined) return null;
    const wired = batteryWired(base, battery, { count, box, phases }, stands);
    return { wired, wiring: batteryChosen(base, box, wired) };
  }, [battery, count, base, box, phases]);
  const ask = useMemo(() => {
    if (placed === null || on === null) return null;
    const { joins } = placed.wired;
    return { ...on, wiring: placed.wiring, of: { battery: joins === 'ac' ? joins : joins.box } };
  }, [placed, on]);
  const homes = useWiringAsk('homes', ground, ask, tries);
  const told = ask !== null && !homes.coming && !homes.failed && homes.answer !== null;
  const home = told ? (homes.answer?.[0] ?? null) : null;
  const draft = useMemo(() => {
    if (placed === null || home === null || base === null) return null;
    return batteryChosen(base, box, { ...placed.wired, place: home });
  }, [placed, home, base, box]);
  const room = home !== null ? 'found' : told ? 'none' : 'coming';
  return { draft, room, failed: homes.failed };
}

interface BatteryInput {
  readonly looked: BatteryLooked | null;
  /** The wiring that stands, or the one offered. */
  readonly wiring: StudioWiring | null;
  readonly on: WiringOn | null;
  readonly ground: PanelGround | null;
  readonly models: readonly InverterOffered[] | null;
  readonly phases: 1 | 3;
  readonly tries: number;
}

/** The batteries of the catalog that can be used where one is looked at. */
function useBatteryOffers({ looked, wiring, on, ground, models, phases, tries }: BatteryInput) {
  const read = useWiringBatteries(looked !== null);
  const batteries = read.kind === 'ready' ? read.value : null;
  const box = looked?.box ?? null;
  const alone = (looked?.leastHours ?? 0) > 0;
  const linesAsk = useMemo(() => {
    // An offer off the grid is of inverters that hold a battery themselves.
    if (box === null || on === null || wiring === null || models === null || alone) return null;
    const at = wiring.boxes.findIndex(({ id }) => id === box);
    return { ...on, wiring, models, one: wiring.boxes.length < 2 || at < 0 ? null : at };
  }, [box, on, wiring, models, alone]);
  const lines = useWiringAsk('choices', ground, linesAsk, tries);
  const told = linesAsk === null || lines.answer !== null || lines.failed;
  const ask = useMemo((): BatteriesAsk | null => {
    if (looked === null || wiring === null || batteries === null) return null;
    return {
      ...{ batteries, phases, leastHours: looked.leastHours, solarKw: acKwOf(wiring) },
      box: looked.box === null ? null : specOf(wiring, looked.box),
      hybrids: hybridsOf(lines.answer, models ?? []),
    };
  }, [looked, wiring, batteries, phases, lines.answer, models]);
  const offers = useMemo(() => {
    const found = ask === null ? null : batteryOffersOf(ask);
    // Those that need another inverter come last: with none before them the first is not known yet.
    return told || found?.[0]?.hybrid === null ? found : null;
  }, [ask, told]);
  const again = read.kind === 'failed' ? read.retry : null;
  return { batteries, ask, offers, again, failed: again !== null || lines.failed };
}

/**
 * A battery looked at before its yes (`T-M05-006`, `E11` `E33` `E42`): which ones can be used, what each
 * does in a power cut, and the wiring with it on its own place, so the house shows it at once.
 */
export function useWiringBattery(input: BatteryInput): WiringBatteryRead {
  const { looked, wiring, on, ground, models, phases, tries } = input;
  const { batteries, ask, offers, again, failed } = useBatteryOffers(input);
  const box = looked?.box ?? null;
  const has = looked === null || wiring === null ? null : batteryNow(wiring, looked.box);
  const picked = useMemo(
    () =>
      looked === null || ask === null || offers === null
        ? null
        : lookedAt(looked, ask, offers, has),
    [looked, ask, offers, has],
  );
  const hybrid = looked?.swaps === true ? (picked?.hybrid ?? null) : null;
  const swap = useHybridSwap({ hybrid, box, wiring, on, ground, models, tries });
  const base = hybrid === null ? wiring : swap.wiring;
  const battery = batteries?.find(({ key }) => key === picked?.key) ?? null;
  // A battery that needs another inverter is only drawn beside that one.
  const fits = picked !== null && (picked.hybrid === null || hybrid !== null);
  const at = useBatteryHome({
    ...{ box, phases, on, ground, tries },
    battery: fits ? battery : null,
    count: picked?.count ?? 1,
    base,
  });
  const twice = useMemo(() => {
    const first = offers?.[0];
    return ask === null || first === undefined ? null : batteryTwice(first, ask);
  }, [ask, offers]);
  const without = looked?.pick === 'none' && has !== null;
  const none = useMemo(
    () => (without && wiring !== null ? batteryChosen(wiring, box, null) : null),
    [without, wiring, box],
  );
  return {
    ...{ batteries, offers, looked: picked, draft: none ?? at.draft, room: at.room },
    ...{ base, has, stood: wiring },
    own: [offers?.[0], twice].flatMap((offer) => offer ?? []),
    ...{ refused: swap.refused, failed: failed || swap.failed || at.failed, again },
  };
}
