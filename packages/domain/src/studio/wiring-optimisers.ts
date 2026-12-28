import type { StudioDocument } from './document';
import type { PanelFacts, PanelRow } from './panels';
import {
  endsOnBox,
  type OptimiserFacts,
  type StudioWiring,
  type WiredOptimisers,
  type WiredString,
  type WiringAir,
} from './wiring';
import { type BatteryRefusal, worksWith } from './wiring-battery';
import { panelVoltsOf, type WiringRules } from './wiring-lengths';
import { type PanelAt, panelKey, panelsOfRuns, type RowsRead, runsOfPanels } from './wiring-runs';
import { wiringSiteOf } from './wiring-site';

/**
 * A small part under a panel in shade, so its string no longer sinks to its power. It is
 * offered for the shaded panels only; a brand that needs one under every panel of a string says so.
 */

/** An optimiser of the company's catalog; `key` is what the page knows it by. */
export interface CatalogOptimiser extends Omit<WiredOptimisers, 'under'> {
  readonly key: string;
}

/** Why an optimiser does not stand under a panel. */
export type OptimiserRefusal =
  | Extract<BatteryRefusal, 'other_brand'>
  /** The panel gives more than it takes: kW, volts on a cold dawn, or amps. */
  | 'panel_too_strong'
  /** A part that only watches or only shuts off wins no power back. */
  | 'wins_nothing';

/** Why a part does not stand under a panel beside an inverter of a brand; `null`: it does. */
export function optimiserRefuses(
  { does, ratedInputW, maxV, maxA, worksWith: brands }: OptimiserFacts,
  { panel, hold }: { readonly panel: PanelFacts; readonly hold: PanelRow['hold'] },
  brand: string,
  air: Pick<WiringAir, 'coldC' | 'hotC'>,
  rules: WiringRules,
): OptimiserRefusal | null {
  if (does != null && does !== 'optimise') return 'wins_nothing';
  if (!worksWith(brands, brand)) return 'other_brand';
  const coldV = panelVoltsOf(panel, hold, air, rules)?.coldV ?? 0;
  const most = Number.POSITIVE_INFINITY;
  const strong =
    (panel.watt ?? 0) > (ratedInputW ?? most) ||
    coldV > (maxV ?? most) ||
    (panel.iscA ?? 0) > (maxA ?? most);
  return strong ? 'panel_too_strong' : null;
}

/** The panels of some strings that one of these must stand under: those in shade, or all where it asks so. */
export function panelsForOptimiser(
  { everyPanel }: Pick<OptimiserFacts, 'everyPanel'>,
  strings: readonly WiredString[],
  dark: ReadonlySet<string>,
): readonly PanelAt[] {
  return strings.flatMap(({ runs }) => {
    const panels = panelsOfRuns(runs);
    const shaded = panels.filter((panel) => dark.has(panelKey(panel)));
    return everyPanel === 'yes' && shaded.length > 0 ? panels : shaded;
  });
}

/** What a part is looked for: to win power back on the panels in shade, or to shut each panel off. */
export type PartJob = 'optimise' | 'shut_off';

/** The panels of some strings that need a part for a job. */
const panelsNeeding = (
  job: PartJob,
  spec: OptimiserFacts,
  strings: readonly WiredString[],
  dark: ReadonlySet<string>,
): readonly PanelAt[] =>
  job === 'optimise'
    ? panelsForOptimiser(spec, strings, dark)
    : strings.flatMap(({ runs }) => panelsOfRuns(runs));

/**
 * The first part of the catalog that does a job on some strings, with the panels it goes under; `null` where
 * none of them stands under each of those panels beside its inverter.
 */
export function partFor(
  { panels, wiring }: Pick<StudioDocument, 'panels'> & { readonly wiring: StudioWiring },
  ask: {
    readonly job: PartJob;
    readonly strings: readonly WiredString[];
    readonly parts: readonly CatalogOptimiser[];
    readonly dark: ReadonlySet<string>;
  },
  rules: WiringRules,
): { readonly part: CatalogOptimiser; readonly panels: readonly PanelAt[] } | null {
  const { job, parts, dark } = ask;
  const site = wiringSiteOf({ panels });
  // A small inverter does both of itself.
  const strings = ask.strings.filter(({ to }) => endsOnBox(to));
  const brands = new Map(wiring.models.map(({ id, brand }) => [id, brand]));
  const brandAt = new Map(wiring.boxes.map(({ id, model }) => [id, brands.get(model) ?? '']));
  // Beside those that stand only the same model is offered: another one would take their place everywhere.
  const { optimisers: standing } = wiring;
  for (const part of parts) {
    if ((part.spec.does ?? 'optimise') !== job) continue;
    if (job === 'optimise' && standing !== undefined && !samePart(standing, part)) continue;
    // What it is asked for here it does: only its limits and its brand are weighed.
    const spec: OptimiserFacts = { ...part.spec, does: 'optimise' };
    const fits = strings.every((string) => {
      const brand = endsOnBox(string.to) ? (brandAt.get(string.to.box) ?? '') : '';
      return panelsNeeding(job, part.spec, [string], dark).every((panel) => {
        const kind = site.kind(panel);
        const row = site.row(panel.row);
        if (kind === undefined || row === undefined) return false;
        const under = { panel: kind.spec, hold: row.hold };
        return optimiserRefuses(spec, under, brand, wiring.air, rules) === null;
      });
    });
    const under = panelsNeeding(job, part.spec, strings, dark);
    if (fits && under.length > 0) return { part, panels: under };
  }
  return null;
}

/** Whether each panel on a string has a part under it that shuts it off, or a small inverter. */
export function allShutOff({ strings, optimisers }: StudioWiring): boolean {
  const off =
    optimisers?.spec.does === 'shut_off' ? optimisedPanels({ optimisers }) : new Set<string>();
  return strings.every(
    ({ runs, to }) =>
      !endsOnBox(to) || panelsOfRuns(runs).every((panel) => off.has(panelKey(panel))),
  );
}

type PartName = Pick<WiredOptimisers, 'item' | 'model'>;
/** Whether two parts are one of the catalog. */
export const samePart = (a: PartName, b: PartName): boolean =>
  a.item === b.item && a.model === b.model;

/** The wiring with one of these under each of some panels, beside those that have one of the same model. */
export function optimisersSet(
  wiring: StudioWiring,
  { key: _key, ...part }: CatalogOptimiser,
  panels: readonly PanelAt[],
  rows: RowsRead,
): StudioWiring {
  const { optimisers: was } = wiring;
  const same = was !== undefined && samePart(was, part);
  const all = [...(same ? panelsOfRuns(was.under) : []), ...panels];
  const each = new Map(all.map((panel) => [panelKey(panel), panel]));
  if (each.size === 0) return wiring;
  return { ...wiring, optimisers: { ...part, under: runsOfPanels([...each.values()], rows) } };
}

/** The wiring with none under the panels of some strings. */
export function optimisersOff(
  { optimisers, ...rest }: StudioWiring,
  strings: readonly WiredString[],
  rows: RowsRead,
): StudioWiring {
  if (optimisers === undefined) return rest;
  const off = new Set(strings.flatMap(({ runs }) => panelsOfRuns(runs).map(panelKey)));
  const left = panelsOfRuns(optimisers.under).filter((panel) => !off.has(panelKey(panel)));
  return left.length === 0
    ? rest
    : { ...rest, optimisers: { ...optimisers, under: runsOfPanels(left, rows) } };
}

/** The panels with one of these under them, by key. */
export const optimisedPanels = ({
  optimisers,
}: Pick<StudioWiring, 'optimisers'>): ReadonlySet<string> =>
  new Set(panelsOfRuns(optimisers?.under ?? []).map(panelKey));

/** The panels that shade pulls down by themselves, by key: a part that only shuts off wins no power back. */
export const panelsAlone = (wiring: Pick<StudioWiring, 'optimisers'>): ReadonlySet<string> =>
  wiring.optimisers?.spec.does === 'shut_off' ? new Set() : optimisedPanels(wiring);
