import type { OfferPick, WiringFault, WiringStepState } from '@raylinea/domain';
import type { ModelLine, OfferedWiring } from '@raylinea/domain/studio-kernel';
import type { InverterOffered } from './inverter-kind-of';
import type { WiringOfferRead } from './use-wiring-offer';
import type { WiringWorks } from './use-wiring-works';
import type { WiringAirRead } from './wiring-air-read';
import { faultShown } from './wiring-fault-shown';
import type { InverterNamed, ModelRow, OfferTile, OfferView, OfferWhy } from './wiring-offer-shown';
import { footOfOffered } from './wiring-open-acts';

/** An inverter's name and its kW; a catalog's one and a design's one read alike. */
export const inverterNamed = ({
  brand,
  model,
  spec,
}: Pick<InverterOffered, 'brand' | 'model' | 'spec'>): InverterNamed => ({
  ...{ brand, model },
  kw: ('acKw' in spec ? spec.acKw : null) ?? null,
});

/** The models of the catalog as the rows of a list. */
export function modelRowsOf(
  lines: readonly ModelLine[],
  models: readonly InverterOffered[],
  inUse: ReadonlySet<string>,
): readonly ModelRow[] {
  const rows = lines.flatMap((line) => modelRowOf(line, models, inUse) ?? []);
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
  inUse: ReadonlySet<string>,
): ModelRow | null {
  const model = models.find(({ key }) => key === line.key);
  if (model === undefined) return null;
  const named = {
    ...inverterNamed(model),
    ...{ key: line.key, stock: model.stock, inUse: inUse.has(line.key), twin: false },
  };
  if ('why' in line) return { ...named, fits: false, why: line.why };
  const { count, panels, others, left, inBand, over } = line;
  return { ...named, fits: true, count, panels, others, left, big: !inBand && !over, over };
}

const samePick = (a: OfferPick, b: OfferPick): boolean =>
  typeof a === 'string' || typeof b === 'string' ? a === b : a.key === b.key && a.count === b.count;

/** Two inverters: one that stops leaves half; with more, most still works. */
const spareWhy = ({ count }: OfferedWiring): OfferWhy => (count === 2 ? 'half' : 'most');

function tilesOf(
  { offered }: WiringOfferRead,
  pick: OfferPick,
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
  ...(['string', 'no_way', 'three_phase', 'one_phase', 'over_panels', 'thin_cable'] as const),
  ...([
    'indoors',
    'blocked',
    'one_phase_meter',
    'over_load',
    'cold_guess',
    'guessed',
    'big',
    'free',
  ] as const),
  ...(['transformer', 'shut_off', 'full'] as const),
]);

export function offerViewOf(input: {
  readonly state: WiringStepState;
  readonly panels: number;
  readonly off: number;
  readonly over: boolean;
  readonly air: WiringAirRead;
  readonly models: readonly InverterOffered[] | null;
  readonly modelsFailed: boolean;
  readonly offer: WiringOfferRead;
  readonly works: WiringWorks | null;
  readonly phases: 1 | 3 | null;
}): OfferView {
  const { state, panels, off, over, air, models, offer, works, phases } = input;
  const shown = models ?? [];
  const tiles = tilesOf(offer, state.pick, shown);
  const none = offer.offered?.none ?? null;
  const base = { panels, off, over, tiles, all: shown.length };
  const wiring = offer.laid === null ? null : works;
  const figures =
    wiring === null
      ? null
      : {
          panelKw: wiring.read.panelKw,
          strings: wiring.read.strings.length,
          acKw: wiring.read.acKw,
          phases,
        };
  const said = wiring?.faults.find(({ kind }) => SAID_BEFORE.has(kind)) ?? null;
  const note = said === null ? null : faultShown(said);
  const noteOpens = wiring !== null && said !== null && footOfOffered(said, wiring) !== null;
  const working = offer.coming || air.kind === 'coming' || models === null;
  const nothing = { ...base, working, figures, note, noteOpens, none: null };
  if (offer.failed || input.modelsFailed) return { ...nothing, state: 'failed', working: false };
  if (air.kind === 'unknown') return { ...nothing, state: 'no_air', working: false };
  if (offer.refused !== null) {
    const refused = { why: offer.refused, least: null, near: [] };
    return { ...nothing, state: 'none', none: refused };
  }
  if (none !== null) {
    const near = modelRowsOf(none.near, shown, new Set());
    return { ...nothing, state: 'none', none: { why: none.why, least: none.least, near } };
  }
  return { ...nothing, state: offer.laid === null ? 'coming' : 'offered' };
}
