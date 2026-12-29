import type { WiringCables } from './cables';
import type { StudioDocument } from './document';
import { endsOnBox, type InverterFacts, type StudioWiring } from './wiring';
import type { SourceId } from './wiring-ids';
import { isSmall, unitsUnder } from './wiring-lines';
import { panelsAlone } from './wiring-optimisers';
import { lineKw } from './wiring-phases';
import type { WiringWorked } from './wiring-protect';
import type { WiringRead } from './wiring-reads';
import { type PanelAt, panelKey, panelsOfRuns } from './wiring-runs';
import { wiringSiteOf } from './wiring-site';
import { kwOf } from './wiring-work';

/** What the wiring of a design says of its year: the inverters that its panels feed, and what its cables lose. */

/** An inverter, or the small ones of one line together, with their panels. */
export interface YearFeed {
  readonly panels: readonly PanelAt[];
  readonly panelKw: number;
  /** The most it gives; `null` where its datasheet does not say. */
  readonly acKw: number | null;
  /** `null` where its datasheet does not say. */
  readonly efficiencyPercent: number | null;
}

/** What the cables lose at full power, in percent of what goes through them; `null` where none of them is worked out. */
export interface YearCables {
  readonly dcFullPercent: number | null;
  readonly acFullPercent: number | null;
}

/** The inverters of a wiring with the panels on them; one with none is left out. */
export function yearFeedsOf(document: StudioDocument, read: WiringRead): readonly YearFeed[] {
  const site = wiringSiteOf(document);
  const boxes = read.boxes.map(({ nth, panelKw, spec }): YearFeed => {
    const panels = read.strings.filter(({ box }) => box === nth).flatMap((each) => each.panels);
    return {
      ...{ panels, panelKw },
      ...{ acKw: spec?.acKw ?? null, efficiencyPercent: spec?.efficiencyPct ?? null },
    };
  });
  const specs = new Map<string, InverterFacts>(
    (document.wiring?.models ?? []).map(({ id, spec }) => [id, spec]),
  );
  const lines = read.strings.flatMap(({ string: { to }, panels }): YearFeed[] => {
    const spec = endsOnBox(to) ? undefined : specs.get(to.line);
    if (spec === undefined || !isSmall(spec)) return [];
    const acKw = lineKw(spec, unitsUnder(spec, panels)) || null;
    return [{ panels, panelKw: kwOf({ site }, panels), acKw, efficiencyPercent: null }];
  });
  return [...boxes, ...lines].filter(({ panelKw }) => panelKw > 0);
}

/**
 * The panels that one current goes through, string by string. One with an optimiser under it makes a
 * current of its own, and so does each panel of a small inverter: none of them is here.
 */
export function sharedCurrentsOf(
  wiring: Pick<StudioWiring, 'strings' | 'optimisers'> | undefined,
): readonly (readonly PanelAt[])[] {
  const alone = wiring === undefined ? new Set<string>() : panelsAlone(wiring);
  return (wiring?.strings ?? [])
    .filter(({ to }) => endsOnBox(to))
    .map(({ runs }) => panelsOfRuns(runs).filter((panel) => !alone.has(panelKey(panel))))
    .filter((panels) => panels.length > 1);
}

/** What each string's own way loses: its cable, and the thick one from its combiner. One not worked out is left out. */
function dcLostOf(
  { combinerStands }: Pick<WiringCables, 'combinerStands'>,
  { strings, combiners }: Pick<WiringWorked, 'strings' | 'combiners'>,
): ReadonlyMap<string, number> {
  const lost = new Map<string, number>(strings.map((each) => [each.string, each.lossPercent]));
  for (const { box, nth, strings: joined } of combinerStands) {
    const thick = combiners.find((each) => each.box === box && each.nth === nth);
    for (const string of joined) {
      const own = lost.get(string);
      if (thick === undefined || own === undefined) lost.delete(string);
      else lost.set(string, own + thick.lossPercent);
    }
  }
  return lost;
}

/** What the way of each inverter, or line of small ones, loses up to where solar joins. */
function acLostOf({ grid }: Pick<WiringWorked, 'grid'>): ReadonlyMap<SourceId, number> {
  const lost = new Map<SourceId, number>();
  for (const { from, amps, lossPercent } of grid) {
    // With no amps no inverter on it says its power: what it loses is not known.
    if (amps <= 0) continue;
    for (const source of from) lost.set(source, (lost.get(source) ?? 0) + lossPercent);
  }
  return lost;
}

/** What some panels' way loses; `null`: not worked out. */
interface Way {
  readonly kw: number;
  readonly lost: number | null;
}

/** The mean of the ways that are worked out, by the panels each carries. */
function meanLost(ways: readonly Way[]): number | null {
  let [kw, sum] = [0, 0];
  for (const { kw: own, lost } of ways) {
    if (lost === null) continue;
    kw += own;
    sum += own * lost;
  }
  return kw === 0 ? null : sum / kw;
}

/** What the cables of a wiring lose, each way weighed by the panels it carries. */
export function yearCablesOf(
  document: StudioDocument,
  read: WiringRead,
  stands: Pick<WiringCables, 'combinerStands'>,
  worked: Pick<WiringWorked, 'strings' | 'combiners' | 'grid'>,
): YearCables {
  const site = wiringSiteOf(document);
  const boxes = new Map(read.boxes.map(({ nth, box }) => [nth, box.id]));
  const [dcOf, acOf] = [dcLostOf(stands, worked), acLostOf(worked)];
  const ways = read.strings.map(({ string, box, panels }) => {
    const source = box === null ? string.id : boxes.get(box);
    return {
      kw: kwOf({ site }, panels),
      // Small inverters stand at their panels: there is no way before them.
      dc: box === null ? 0 : (dcOf.get(string.id) ?? null),
      ac: source === undefined ? null : (acOf.get(source) ?? null),
    };
  });
  return {
    dcFullPercent: meanLost(ways.map(({ kw, dc }) => ({ kw, lost: dc }))),
    acFullPercent: meanLost(ways.map(({ kw, ac }) => ({ kw, lost: ac }))),
  };
}
