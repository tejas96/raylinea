import type { ModelLine, OfferPick, WiringFault } from '@raylinea/domain';
import type { OfferedWiring } from '@raylinea/domain/studio-kernel';
import type { InverterOffered } from './inverter-kind-of';
import type { WiringOfferRead } from './use-wiring-offer';
import type { WiringWorks } from './use-wiring-works';
import type { WiringAirRead } from './wiring-air-read';
import { faultShown } from './wiring-fault-shown';
import type { ModelRow, OfferTile, OfferView, OfferWhy } from './wiring-offer-shown';
import { footOfOffered } from './wiring-open-acts';
import type { InverterNamed } from './wiring-parts-shown';

/** An inverter's name and its kW; a catalog's one and a design's one read alike. */
export const inverterNamed = ({
  brand,
  model,
  spec,
}: Pick<InverterOffered, 'brand' | 'model' | 'spec'>): InverterNamed => ({
  ...{ brand, model },
  kw: ('acKw' in spec ? spec.acKw : null) ?? null,
});

/** The models a list has first: what stands of each, or `null` for one that is only offered. */
export type ModelsInUse = ReadonlyMap<
  string,
  Pick<Extract<ModelRow, { fits: true }>, 'count' | 'panels' | 'others'> | null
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
  const { count, panels, others, left, load } = line;
  return { ...named, fits: true, count, panels, others, left, load };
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
  const { best = null, spare = null } = offered ?? {};
  const first =
    best === null ? [] : tile(best.key, best.count, 'best', best.inBand ? 'best' : 'nearest');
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

const figuresOf = ({ read }: WiringWorks, phases: 1 | 3 | null): OfferView['figures'] => ({
  ...{ panelKw: read.panelKw, strings: read.strings.length, acKw: read.acKw, phases },
});

/** Why there is nothing to say yes to; `null` where there is, or will be. */
function noneOf(
  { offered, pick, refused }: WiringOfferRead,
  models: readonly InverterOffered[],
): OfferView['none'] {
  if (refused !== null) return { why: refused, least: 0, oneWay: false, near: [] };
  const none = offered?.none ?? null;
  // Of the nearest a person may take one all the same; a meter that must change is asked for first.
  if (none === null || (typeof pick === 'object' && none.why !== 'one_phase')) return null;
  return { ...none, near: modelRowsOf(none.near, models, NONE_IN_USE) };
}

export function offerViewOf(input: {
  readonly panels: number;
  readonly off: number;
  readonly over: boolean;
  readonly bare: boolean;
  readonly air: WiringAirRead;
  readonly models: readonly InverterOffered[] | null;
  readonly modelsFailed: boolean;
  readonly offer: WiringOfferRead;
  readonly works: WiringWorks | null;
  readonly phases: 1 | 3 | null;
}): OfferView {
  const { panels, off, over, bare, air, models, offer, works, phases } = input;
  const shown = models ?? [];
  const tiles = tilesOf(offer, shown);
  const base = { panels, off, over, bare, tiles, all: models?.length ?? null };
  const wiring = offer.laid === null ? null : works;
  const figures = wiring && figuresOf(wiring, phases);
  const said = wiring?.faults.find(({ kind }) => SAID_BEFORE.has(kind)) ?? null;
  const note = said === null ? null : faultShown(said);
  const noteOpens = wiring !== null && note !== null && footOfOffered(note, wiring) !== null;
  const working = offer.coming || air.kind === 'coming' || models === null;
  const nothing = { ...base, working, figures, note, noteOpens, none: null };
  if (offer.failed || input.modelsFailed) return { ...nothing, state: 'failed', working: false };
  if (air.kind === 'unknown') return { ...nothing, state: 'no_air', working: false };
  const none = noneOf(offer, shown);
  if (none !== null) return { ...nothing, state: 'none', none };
  return { ...nothing, state: offer.laid === null ? 'coming' : 'offered' };
}
