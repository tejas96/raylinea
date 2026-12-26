import type { WiringGround } from './wiring-ground';
import { type LayAnswer, type LayAsk, panelsToLay, wiringLaidOf } from './wiring-lay';
import type { AskedBox } from './wiring-lay-places';
import { isSmall, lineShape, type SmallFacts, smallFitOf, unitsUnder } from './wiring-lines';
import type { PlacedPanel, RoofPanels } from './wiring-maker-groups';
import {
  gapOnceShared,
  isOnePhase,
  lineKw,
  NOTHING_ON,
  type OnPhases,
  sunOn,
} from './wiring-phases';
import type { CatalogInverter } from './wiring-shapes';
import { siteKw, wiringSiteOf } from './wiring-site';
import { phasesOrGuess } from './wiring-supply';
import { type LaidLine, sameModel } from './wiring-taken';
import type { OfferedLines } from './wiring-wants';

/**
 * The AC lines of small inverters over a roof: as few as carry the panels, as even as they go,
 * each walked along the rows so its cable is short. Any panel may stand on any line, so nothing is left out
 * for its length, its side or its shade.
 */

/** A number shared into parts that differ by one at most, the bigger ones first. */
const evenParts = (total: number, parts: number): readonly number[] =>
  Array.from({ length: parts }, (_, i) => Math.floor(total / parts) + (i < total % parts ? 1 : 0));

interface Shape {
  /** The panels on one small inverter. */
  readonly unit: number;
  /** The most of them on one line. */
  readonly most: number;
}

/** The least lines that carry so many panels. */
const leastLines = (panels: readonly PlacedPanel[], { unit, most }: Shape): number =>
  Math.ceil(Math.ceil(panels.length / unit) / most);

/** Panels in the order a line walks them, cut into so many lines, as even as units allow. */
function cut(panels: readonly PlacedPanel[], { unit }: Shape, lines: number): PlacedPanel[][] {
  let at = 0;
  return evenParts(Math.ceil(panels.length / unit), lines).map((count) => {
    const line = panels.slice(at, at + count * unit);
    at += count * unit;
    return line;
  });
}

/** The panels that may share a line, in the order it walks them, and in how many lines they are cut. */
interface Band {
  readonly panels: readonly PlacedPanel[];
  readonly lines: number;
}

const unitsALine = ({ panels, lines }: Band, { unit }: Shape): number =>
  Math.ceil(panels.length / unit) / lines;

/** One line more, where the lines are the longest; `null` where each has one unit. */
function oneMore(bands: readonly Band[], shape: Shape): readonly Band[] | null {
  const [longest] = [...bands].sort((a, b) => unitsALine(b, shape) - unitsALine(a, shape));
  if (longest === undefined || unitsALine(longest, shape) <= 1) return null;
  return bands.map((band) => (band === longest ? { ...band, lines: band.lines + 1 } : band));
}

/**
 * The lines of some bands: the fewest, or a few more where that puts the 3 phases of the meter as near as
 * the market asks; `gapKw` is `null` where no phase is chosen.
 */
function linesOfBands(
  bands: readonly Band[],
  shape: Shape,
  even: {
    readonly gapKw: (lines: readonly PlacedPanel[][]) => number;
    readonly mostKw: number;
  } | null,
): readonly PlacedPanel[][] {
  const linesIn = (some: readonly Band[]) =>
    some.flatMap(({ panels, lines }) => cut(panels, shape, lines));
  const fewest = linesIn(bands);
  if (even === null || even.gapKw(fewest) <= even.mostKw) return fewest;
  let now: readonly Band[] | null = bands;
  for (let more = 0; more < MORE_LINES; more++) {
    now = oneMore(now, shape);
    if (now === null) break;
    const lines = linesIn(now);
    if (even.gapKw(lines) <= even.mostKw) return lines;
  }
  return fewest;
}
/** So many lines more are looked at: past them the longer cable is worse than the gap. */
const MORE_LINES = 6;

/**
 * The bands of a roof's panels, and the panels the small inverter does not take. Panels that look two ways
 * may share a line, so one goes on to the next side of its building only where that saves a line.
 */
function bandsOf(
  { groups }: RoofPanels,
  shape: Shape,
  takes: (sort: number) => boolean,
): { readonly bands: readonly Band[]; readonly left: readonly PlacedPanel[] } {
  const all = groups(1);
  const band = (panels: readonly PlacedPanel[]): Band => ({
    panels,
    lines: leastLines(panels, shape),
  });
  const bands = [...new Set(all.map((group) => group.building))].flatMap((building) => {
    const mine = all.filter((group) => group.building === building && takes(group.sort));
    const apart = mine.map(({ panels }) => band(panels));
    const together = band(mine.flatMap(({ panels }) => panels));
    if (together.panels.length === 0) return [];
    return together.lines < apart.reduce((sum, { lines }) => sum + lines, 0) ? [together] : apart;
  });
  return { bands, left: all.flatMap(({ sort, panels }) => (takes(sort) ? [] : panels)) };
}

/** What a site is laid by, for lines: the design with the wiring that the new one takes the place of. */
export type LinesAsk = Omit<LayAsk, 'models' | 'boxes' | 'stays'> & {
  /** Only under the panels on no string: every inverter and every string stays. */
  readonly freeOnly: boolean;
};

/** What the lines are cut for: with the meter not known, for the one such a roof needs. */
const cutFor = ({ air, rules, phases, document }: LinesAsk) => ({
  ...{ air, rules },
  phases: phasesOrGuess(phases, siteKw(document), rules.facts.supply),
});

/** One small inverter over a roof: its lines, and the panels it does not take. */
export interface SmallPlan {
  readonly lines: readonly (readonly PlacedPanel[])[];
  readonly left: readonly PlacedPanel[];
  readonly units: number;
}

/** The lines of one small inverter over some panels; `null` where its datasheet is short, or it takes none. */
export function smallPlanOf(
  panels: RoofPanels,
  spec: SmallFacts,
  { air, rules, phases }: Pick<LayAsk, 'air' | 'rules'> & { readonly phases: 1 | 3 },
  stands: OnPhases = NOTHING_ON,
): SmallPlan | null {
  const shape = lineShape(spec);
  if (shape === null) return null;
  const { supply } = rules.facts;
  const loads = (lines: readonly PlacedPanel[][]) =>
    lines.map((line) => lineKw(spec, unitsUnder(spec, line)));
  const even =
    phases === 3 && isOnePhase(spec)
      ? {
          gapKw: (lines: readonly PlacedPanel[][]) => gapOnceShared(loads(lines), stands),
          mostKw: supply.phaseGapMostKw,
        }
      : null;
  const takes = panels.sorts.map(
    ({ kind, hold }) => smallFitOf(spec, kind.spec, hold, air, rules)?.over === null,
  );
  const { bands, left } = bandsOf(panels, shape, (sort) => takes[sort] === true);
  const lines = linesOfBands(bands, shape, even);
  const units = lines.reduce((sum, line) => sum + Math.ceil(line.length / shape.unit), 0);
  return lines.length === 0 ? null : { lines, left, units };
}

/** The wiring of a design with small inverters under its panels, or under those on no string. */
export function linesLaidOf(
  ground: WiringGround,
  ask: LinesAsk,
  { key: _key, ...facts }: CatalogInverter,
): LayAnswer {
  const { document, freeOnly, ...rest } = ask;
  const kept = freeOnly ? document.wiring : undefined;
  // One more line of a small inverter that stands here already is of the same model.
  const held = (kept?.models ?? []).findIndex((each) => sameModel(each, facts));
  const models = held < 0 ? [...(kept?.models ?? []), facts] : (kept?.models ?? []);
  const line = held < 0 ? models.length - 1 : held;
  const boxes = (kept?.boxes ?? []).map(
    ({ id, model, setBy }): AskedBox => ({
      model: kept?.models.findIndex((each) => each.id === model) ?? 0,
      ...{ was: id, setBy, stays: true },
    }),
  );
  const stays = kept?.strings ?? [];
  const site = wiringSiteOf(document);
  const plan = isSmall(facts.spec)
    ? smallPlanOf(panelsToLay(ask, site, stays), facts.spec, cutFor(ask), kept && sunOn(kept))
    : null;
  if (plan === null) return { ok: false, why: 'no_length' };
  const lay: LayAsk = { document, ...rest, models, boxes, stays: stays.map(({ id }) => id) };
  const lines = plan.lines.map((panels): LaidLine => ({ model: line, panels }));
  // No line takes them, whatever its length.
  const left = plan.left.map((panel) => ({ panel, why: 'no_length' as const }));
  const none = { strings: [], left, boxes: [], spread: 0, crosses: false };
  return wiringLaidOf(ground, lay, site, none, { strings: stays, lines });
}

/** The small inverter that suits a roof best: the fewest panels it does not take, then the first in the list. */
export function smallOfferOf(
  ground: WiringGround,
  ask: LinesAsk,
  models: readonly CatalogInverter[],
): OfferedLines | null {
  const site = wiringSiteOf(ask.document);
  const panels = panelsToLay(ask, site);
  const on = cutFor(ask);
  const [best] = models
    .flatMap((model) => {
      const plan = isSmall(model.spec) ? smallPlanOf(panels, model.spec, on) : null;
      return plan === null ? [] : [{ model, plan }];
    })
    .sort((a, b) => a.plan.left.length - b.plan.left.length);
  if (best === undefined) return null;
  const answer = linesLaidOf(ground, ask, best.model);
  return answer.ok ? { ...answer.laid, key: best.model.key, units: best.plan.units } : null;
}
