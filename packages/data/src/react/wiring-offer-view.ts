import {
  isSmall,
  lineShape,
  type ModelLine,
  type OfferPick,
  type WiringFault,
} from '@raylinea/domain';
import type { OfferedWiring, WiringOffered } from '@raylinea/domain/studio-kernel';
import type { InverterOffered } from './inverter-kind-of';
import type { WiringOfferRead } from './use-wiring-offer';
import type { WiringWorks } from './use-wiring-works';
import type { WiringAirRead } from './wiring-air-read';
import type { AloneView } from './wiring-battery-shown';
import { faultShown } from './wiring-fault-shown';
import { inverterNamed } from './wiring-inverter-name';
import type {
  ModelRow,
  OfferFigures,
  OfferTile,
  OfferView,
  OfferWhy,
  OwnGoes,
} from './wiring-offer-shown';
import { footOfOffered } from './wiring-open-acts';

/** The models a list has first: what stands of each, or `null` for one that is only offered. */
export type ModelsInUse = ReadonlyMap<
  string,
  Pick<Extract<ModelRow, { fits: true }>, 'count' | 'panels' | 'others' | 'lines'> | null
>;
const NONE_IN_USE: ModelsInUse = new Map();

/** The models of the catalog as the rows of a list, the one in use first with its true number. */
export function modelRowsOf(
  lines: readonly ModelLine[],
  models: readonly InverterOffered[],
  inUse: ModelsInUse,
): readonly ModelRow[] {
  const mine = lines.filter(({ key }) => inUse.has(key));
  const first = mine.flatMap((line): readonly ModelRow[] => {
    const stands = inUse.get(line.key) ?? null;
    const found = modelRowOf(line, models, stands !== null);
    if (found === null) return [];
    const row = { ...found, picked: stands === null };
    return [row.fits && stands !== null ? { ...row, ...stands, left: 0 } : row];
  });
  const others = lines.filter(({ key }) => !inUse.has(key));
  const rows = [...first, ...others.flatMap((line) => modelRowOf(line, models, false) ?? [])];
  const named = ({ brand, kw }: ModelRow) => `${brand}|${kw}`;
  const keys = new Map<string, Set<string>>();
  for (const row of rows) {
    keys.set(named(row), (keys.get(named(row)) ?? new Set()).add(row.key));
  }
  return rows.map((row) => ({ ...row, twin: (keys.get(named(row))?.size ?? 0) > 1 }));
}

function modelRowOf(
  line: ModelLine,
  models: readonly InverterOffered[],
  inUse: boolean,
): ModelRow | null {
  const model = models.find(({ key }) => key === line.key);
  if (model === undefined) return null;
  const named = {
    ...inverterNamed(model),
    ...{ key: line.key, stock: model.stock, inUse, picked: false, twin: false },
  };
  if ('why' in line) return { ...named, fits: false, why: line.why };
  if ('units' in line) {
    const { units, longest, left } = line;
    const lines = { count: line.lines, longest };
    const all = { count: units, panels: [1, 1] as const, others: null, load: 'right' as const };
    return { ...named, fits: true, ...all, left, lines };
  }
  const { count, panels, others, left, load } = line;
  return { ...named, fits: true, count, panels, others, left, load, lines: null };
}

const samePick = (a: OfferPick, b: OfferPick): boolean =>
  typeof a === 'string' || typeof b === 'string' ? a === b : a.key === b.key && a.count === b.count;

/** Two inverters: one that stops leaves half; with more, most still works. */
const spareWhy = ({ count }: OfferedWiring): OfferWhy => (count === 2 ? 'half' : 'most');

function tilesOf(
  { offered, pick }: WiringOfferRead,
  models: readonly InverterOffered[],
): readonly OfferTile[] {
  const tile = (key: string, count: number, at: OfferPick, why: OfferWhy): OfferTile[] => {
    const model = models.find((one) => one.key === key);
    return model === undefined
      ? []
      : [{ ...inverterNamed(model), pick: at, count, why, picked: samePick(at, pick) }];
  };
  const { best = null, spare = null, none = null } = offered ?? {};
  const small = none?.small ?? null;
  const first =
    best !== null
      ? tile(best.key, best.count, 'best', best.inBand ? 'best' : 'nearest')
      : small !== null
        ? tile(small.key, small.units, 'best', 'best')
        : [];
  const second = spare === null ? [] : tile(spare.key, spare.count, 'spare', spareWhy(spare));
  if (typeof pick === 'string') return [...first, ...second];
  // One picked from the list takes the second tile's place, so the best stays beside it.
  return [...first, ...tile(pick.key, pick.count, pick, 'picked')];
}

/** What a person should know before the yes; anything else shows once the wiring stands. */
const SAID_BEFORE: ReadonlySet<WiringFault['kind']> = new Set([
  ...([
    'string',
    'no_way',
    'meter_gone',
    'three_phase',
    'one_phase',
    'over_panels',
    'thin_cable',
  ] as const),
  ...([
    'indoors',
    'blocked',
    'one_phase_meter',
    'over_load',
    'cold_guess',
    'guessed',
    'big',
    'too_big',
    'free',
  ] as const),
  ...(['transformer', 'shut_off', 'full'] as const),
]);

/** The four numbers of the wiring looked at. */
function figuresOf(works: WiringWorks | null, phases: 1 | 3 | null): OfferFigures | null {
  if (works === null) return null;
  const { strings, panelKw, acKw } = works.read;
  const lines = strings.filter(({ line }) => line !== null).length;
  return { panelKw, strings: strings.length - lines, lines, acKw, phases };
}

/** The one thing to know before the yes, and whether a press on it leads anywhere. */
function noteBefore(works: WiringWorks | null): Pick<OfferView, 'note' | 'noteOpens'> {
  const said = works?.faults.find(({ kind }) => SAID_BEFORE.has(kind));
  if (works === null || said === undefined) return { note: null, noteOpens: false };
  const note = faultShown(said);
  return { note, noteOpens: footOfOffered(note, works) !== null };
}

/** Why there is nothing of strings to say yes to; `null` where there is, or will be. Small ones may still do. */
function noneOf(
  { offered, laid, pick, refused }: WiringOfferRead,
  models: readonly InverterOffered[],
): Pick<OfferView, 'state' | 'none'> | null {
  if (refused !== null) {
    return { state: 'none', none: { why: refused, least: 0, oneWay: false, near: [], each: 1 } };
  }
  if (!offered?.none) return null;
  const { small, near, ...none } = offered.none;
  // Of the nearest a person may take one all the same; a meter that must change is asked for first.
  const own = typeof pick === 'object' && (small === null || laid !== null);
  if (own && none.why !== 'one_phase') return null;
  return {
    state: small === null ? 'none' : 'few',
    none: { ...none, near: modelRowsOf(near, models, NONE_IN_USE), each: eachOf(small, models) },
  };
}

/** So many panels hang on one small inverter of an offer. */
function eachOf(
  small: NonNullable<WiringOffered['none']>['small'],
  models: readonly InverterOffered[],
): number {
  const spec = models.find(({ key }) => key === small?.key)?.spec;
  return spec !== undefined && isSmall(spec) ? (lineShape(spec)?.unit ?? 1) : 1;
}

export function offerViewOf(input: {
  readonly panels: number;
  readonly off: number;
  readonly own: OwnGoes | null;
  readonly over: boolean;
  readonly bare: boolean;
  readonly air: WiringAirRead;
  readonly models: readonly InverterOffered[] | null;
  readonly modelsFailed: boolean;
  readonly offer: WiringOfferRead;
  readonly works: WiringWorks | null;
  readonly phases: 1 | 3 | null;
  /** The battery of a house no line comes to; `null` for any other. */
  readonly alone: AloneView | null;
}): OfferView {
  const { panels, off, own, over, bare, air, models, offer, works, phases, alone } = input;
  const shown = models ?? [];
  const tiles = tilesOf(offer, shown);
  const base = { panels, off, own, over, bare, tiles, all: models?.length ?? null };
  const wiring = offer.laid === null ? null : works;
  const { note, noteOpens } = noteBefore(wiring);
  const figures = figuresOf(wiring, phases);
  const coming = offer.coming || air.kind === 'coming' || models === null;
  // Its battery is still brought to its place.
  const working = coming || (offer.laid !== null && alone?.room === 'coming' && !alone.failed);
  const nothing = {
    ...base,
    working,
    heights: offer.heights,
    figures,
    note,
    noteOpens,
    alone,
    none: null,
  };
  if (offer.failed || input.modelsFailed) return { ...nothing, state: 'failed', working: false };
  if (air.kind === 'unknown') return { ...nothing, state: 'no_air', working: false };
  const none = noneOf(offer, shown);
  if (none !== null) return { ...nothing, ...none };
  return { ...nothing, state: offer.laid === null ? 'coming' : 'offered' };
}
