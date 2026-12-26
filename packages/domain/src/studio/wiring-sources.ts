import type { SupplyRules } from '../format/wiring-facts';
import { type StudioWiring, WIRING_PHASES, type WiredBoard, type WiringPhase } from './wiring';
import { batteryAt } from './wiring-battery';
import { boardsOf, groupsByKw, mainsOfWiring } from './wiring-boards';
import { type CableName, cableNameOf, type SourceId } from './wiring-ids';
import { isSmall, linesOf, unitsOf } from './wiring-lines';
import { lineKw, sunFeedsOf } from './wiring-phases';

/**
 * What gives its power to the grid's side of a wiring: an inverter, an AC line of small ones,
 * or a battery with an inverter of its own. Each has its breaker on an AC board, and all of one board are
 * added phase by phase.
 */

export interface AcSource {
  /** By the name its cable has. */
  readonly id: SourceId;
  readonly phases: 1 | 3;
  /** Which phase one of 1 phase is on; none on a 1-phase meter. */
  readonly phase?: WiringPhase;
  readonly acKw: number;
  /** The most it gives. */
  readonly amps: number;
  readonly volts: number;
}

const W_PER_KW = 1000;
const ROOT_3 = Math.sqrt(3);

/** The volts of a supply of so many phases. */
export const supplyVolts = (phases: 1 | 3, { shapes }: SupplyRules): number =>
  shapes.find((shape) => shape.phases === phases)?.volts ?? shapes[0]?.volts ?? 1;

/** What a datasheet says of the power a thing gives. */
interface Gives {
  readonly acKw: number;
  readonly phases: 1 | 3;
  readonly maxAcA?: number | null | undefined;
  readonly acV?: number | null | undefined;
}

/** A source of so many kW: its datasheet's amps, else those of its kW. */
function sourceOf(
  id: SourceId,
  { acKw, phases, maxAcA, acV }: Gives,
  phase: WiringPhase | undefined,
  supply: SupplyRules,
): AcSource {
  const volts = acV ?? supplyVolts(phases, supply);
  const amps = maxAcA ?? (acKw * W_PER_KW) / (volts * (phases === 1 ? 1 : ROOT_3));
  return { id, phases, ...(phase === undefined ? {} : { phase }), acKw, amps, volts };
}

/** Everything that feeds the grid's side: the inverters, then the lines, then the battery. */
export function acSourcesOf(wiring: StudioWiring, supply: SupplyRules): readonly AcSource[] {
  const specs = new Map(wiring.models.map(({ id, spec }) => [id, spec]));
  const boxes = wiring.boxes.flatMap(({ id, model, phase }): AcSource[] => {
    const spec = specs.get(model);
    if (spec?.kind !== 'inverter') return [];
    const { acKw, phases, maxAcA, acV } = spec;
    return [sourceOf(id, { acKw: acKw ?? 0, phases: phases ?? 3, maxAcA, acV }, phase, supply)];
  });
  const lines = linesOf(wiring).flatMap(({ string: { id, runs }, to }): AcSource[] => {
    const spec = specs.get(to.line);
    if (spec === undefined || !isSmall(spec)) return [];
    const units = unitsOf(spec, runs);
    const gives: Gives = {
      acKw: lineKw(spec, units),
      phases: spec.phases ?? 1,
      maxAcA: spec.maxAcA == null ? null : spec.maxAcA * units,
      acV: spec.acV,
    };
    return [sourceOf(id, gives, to.phase, supply)];
  });
  const battery = batteryAt(wiring, 'ac');
  if (battery === null) return [...boxes, ...lines];
  const { powerKw, phases, maxA } = battery.spec;
  const gives: Gives = {
    ...{ acKw: (powerKw ?? 0) * battery.count, phases: phases ?? 1 },
    maxAcA: maxA == null ? null : maxA * battery.count,
  };
  return [...boxes, ...lines, sourceOf('ac', gives, battery.phase, supply)];
}

/** The amps of several sources on one cable: added for each phase, and the largest phase counts. */
export function ampsTogether(sources: readonly AcSource[]): number {
  const on = new Map<WiringPhase, number>(WIRING_PHASES.map((phase) => [phase, 0]));
  for (const { amps, phase } of sources) {
    for (const each of phase === undefined ? WIRING_PHASES : [phase]) {
      on.set(each, (on.get(each) ?? 0) + amps);
    }
  }
  return Math.max(...on.values());
}

/** A board of the solar's own on the grid's side: what it is, the cable that leaves it, and what it takes. */
export interface AcBoard {
  readonly board: Omit<WiredBoard, 'place'>;
  readonly cable: CableName;
  readonly from: readonly SourceId[];
  /** Which main board it ends at, from 0, where there is one. */
  readonly main: number;
}

/**
 * The AC boards of a wiring: one for every 6 inverters, then one for every 6 lines of small ones. The
 * battery on the AC side joins the first of them. Where a site is too big for one transformer the lines end
 * at main boards of their own, after those of the inverters.
 */
export function acBoardsOf(wiring: StudioWiring, supply: SupplyRules): readonly AcBoard[] {
  const mains = mainsOfWiring(wiring, supply).filter((group) => group.length > 0);
  const ofBoxes = mains.flatMap((group, main) =>
    boardsOf(group).flatMap((boxes): AcBoard[] => {
      const ids = boxes.map(({ id }) => id);
      const [first] = ids;
      if (first === undefined) return [];
      const cable = cableNameOf({ of: 'board', box: first });
      return [{ board: { kind: 'ac', boxes: ids }, cable, from: ids, main }];
    }),
  );
  const kws = new Map(sunFeedsOf(wiring).map(({ id, acKw }) => [id, acKw]));
  const kwOf = (ids: readonly SourceId[]) => ids.reduce((sum, id) => sum + (kws.get(id) ?? 0), 0);
  const lines = boardsOf(linesOf(wiring)).map((each) => each.map(({ string }) => string.id));
  const all = kwOf([...ofBoxes.flatMap(({ from }) => from), ...lines.flat()]);
  const groups = groupsByKw(lines, kwOf, supply);
  // They join the inverters' own main board while one transformer takes both.
  const from = all > supply.transformerMostKva ? mains.length : 0;
  const mainOf = new Map(
    groups.flatMap((group, i) => group.map((ids) => [ids, from + i] as const)),
  );
  const ofLines = lines.map(
    (ids, nth): AcBoard => ({
      board: { kind: 'ac', boxes: [], nth },
      cable: cableNameOf({ of: 'lines', nth }),
      from: ids,
      main: mainOf.get(ids) ?? 0,
    }),
  );
  const [first, ...more] = [...ofBoxes, ...ofLines];
  if (first === undefined) return [];
  const joined = batteryAt(wiring, 'ac') !== null;
  return [{ ...first, from: joined ? [...first.from, 'ac'] : first.from }, ...more];
}

/** The AC boards that end at each main one; none where one AC board takes all. */
export const boardsByMain = (boards: readonly AcBoard[]): readonly (readonly AcBoard[])[] =>
  boards.length < 2
    ? []
    : [...new Set(boards.map(({ main }) => main))].map((main) =>
        boards.filter((each) => each.main === main),
      );

/**
 * The main boards: none where one AC board takes all, one for each transformer on a site past one. One that
 * no inverter ends at has a number, from 0.
 */
export function mainBoardsOf(boards: readonly AcBoard[]): readonly Omit<WiredBoard, 'place'>[] {
  let nth = 0;
  return boardsByMain(boards).map((group) => {
    const boxes = group.flatMap(({ board }) => board.boxes);
    return { kind: 'main', boxes, ...(boxes.length === 0 ? { nth: nth++ } : {}) };
  });
}
