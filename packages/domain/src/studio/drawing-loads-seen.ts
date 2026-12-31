import { MM_PER_M } from '../format/measurement';
import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { StudioDocument } from './document';
import type { PlanAsk } from './drawing-plan';
import { summed } from './drawing-tables';
import type { GroundPoint } from './ground';
import { madeNothing } from './steel-counted';
import type { SteelFootLoad } from './steel-feet';
import type { SteelFoot } from './steel-frame';
import type { SteelFixings } from './steel-list-fixings';
import type { SteelAnswered } from './steel-list-lines';
import { barKindOf, footAt, placeKeyOf, pointOf, spotFootKey } from './steel-maker';
import { CONCRETE_KG_M3 } from './steel-notes';
import { walkKgAt } from './steel-walks-loads';

/** What stands on the roofs, in whole kilos: each table and each foot, as the Structure step works them out. */

/** The steel of a design as its drawings read it. */
export interface SteelAsked extends Pick<SteelAnswered, 'made' | 'feet' | 'tables' | 'cuts'> {
  /** How the market's joints are made: how far a hole keeps from an edge, and its washers and sleeves. */
  readonly joints: SteelJointFacts;
  /** The screws and hanger bolts that hold rails to their roofs. */
  readonly fixings: SteelFixings;
  /** Where each row lay when its steel was made, by its id: on the picture that a person had open. */
  readonly madeAt: ReadonlyMap<string, GroundPoint>;
  /** The kilos of the raised walkways on each leg that carries one, by the leg's bar. */
  readonly walkKg: ReadonlyMap<number, number>;
  /** The kilos of the walkways that no leg carries, by the id of the roof they are on. */
  readonly walksApartKg: ReadonlyMap<string, number>;
  /** The tables whose steel an engineer draws, by their place in the maker's answer. */
  readonly byEngineer: readonly number[];
}

/** A table's kilos, each a whole number, so a column adds up as it is read. */
export interface TableKilos {
  readonly panels: number;
  readonly steel: number;
  readonly blocks: number;
  readonly walks: number;
  /** Its share of what a weights frame lies under; `null`: nobody said how much. */
  readonly weights: number | null;
  readonly all: number;
  /** The ground that its panels cover. */
  readonly planM2: number;
  readonly panelKnown: boolean;
}

export interface TableLoaded {
  readonly number: number;
  /** Its roof's place in the design. */
  readonly roof: number;
  readonly kilos: TableKilos | 'by_engineer' | 'no_steel';
}

/** What lies under a foot, and how much of the roof it covers, in metres; nothing under a hook, a clamp or a rail. */
export type UnderFoot =
  | { readonly presses: 'block' | 'plate'; readonly sides: readonly [number, number] }
  /** One of the legs on a block that joined its neighbours', with its share of the block. */
  | { readonly presses: 'share'; readonly m2: number }
  | { readonly presses: 'foot' };

/** One foot of a table: what it takes, and what lies under it. */
export type FootLoaded = UnderFoot & {
  readonly table: number;
  readonly roof: number;
  readonly at: GroundPoint;
  readonly leg: boolean;
  /** Its bar in the maker's answer; `null`: a part on the roof. */
  readonly bar: number | null;
  /** Panels, steel and a raised walkway. */
  readonly kg: number;
  /** The block under it, a joined one its share of it; 0 with none. */
  readonly block: number;
};

export interface LoadsSeen {
  readonly tables: readonly TableLoaded[];
  readonly feet: readonly FootLoaded[];
}

/** The load of each table that has one, by its place in the maker's rows. */
const loadsOf = ({ tables }: SteelAsked) => new Map(tables.map((load) => [load.row, load]));

/** The kilos of every weights frame on each square metre of its tables; `null`: not said. */
function weightsOf(
  document: StudioDocument,
  { made }: SteelAsked,
  loads: ReturnType<typeof loadsOf>,
) {
  const frames = document.steel?.frames ?? [];
  return new Map(
    frames
      .filter(({ ready }) => ready === 'weights')
      .map(({ id, ballast }) => {
        const own = made.rows.filter(({ frame }) => frame === id);
        const m2 = summed(own, ({ index }) => loads.get(index)?.planM2 ?? 0);
        const kg = ballast === null ? null : ballast.kgEach.value * ballast.count;
        return [id, kg === null || m2 === 0 ? null : kg / m2] as const;
      }),
  );
}

/** What lies under each place that the steel stands on. */
function footsOf({ made }: SteelAsked): ReadonlyMap<string, SteelFoot> {
  const foots = new Map<string, SteelFoot>();
  for (let i = 0; i < made.spots.count; i++) {
    const foot = footAt(made, spotFootKey(made.spots, i));
    if (foot !== undefined) foots.set(placeKeyOf(made.spots, i), foot);
  }
  return foots;
}

const metresOf = (mm: number): number => mm / MM_PER_M;

/** Whether one of these feet carries a raised walkway. */
export const walksOn = (
  feet: readonly FootLoaded[],
  { walkKg }: Pick<SteelAsked, 'walkKg'>,
): boolean => feet.some(({ bar }) => walkKgAt(walkKg, bar) > 0);

/** The one that presses the most, with its block; `null`: there is none. */
export const heaviestFoot = (feet: readonly FootLoaded[]): FootLoaded | null =>
  feet.reduce<FootLoaded | null>(
    (most, one) => (most === null || one.kg + one.block > most.kg + most.block ? one : most),
    null,
  );

/** What a foot stands on: its block, its share of a joined one, or its base plate. */
function standsOn(foot: SteelFoot | undefined, blockKg: number): UnderFoot {
  if (foot === undefined) return { presses: 'foot' };
  if (blockKg > 0) {
    const [long, wide, high] = foot.sizeMm.map(metresOf) as [number, number, number];
    const m2 = blockKg / CONCRETE_KG_M3 / high;
    const alone = Math.abs(m2 - long * wide) < 1e-3;
    return alone ? { presses: 'block', sides: [long, wide] } : { presses: 'share', m2 };
  }
  if (foot.kind !== 'bolt') return { presses: 'foot' };
  const [long, wide] = foot.plateMm.map(metresOf) as [number, number, number];
  return { presses: 'plate', sides: [long, wide] };
}

/** Where a foot stands: a leg at its base, a short rail in its middle, a part of the roof at its own place. */
function placeOfFoot({ made }: SteelAsked, { bar, spot }: SteelFootLoad, step: GroundPoint) {
  const at = ([east = 0, north = 0]: readonly number[]): GroundPoint => ({
    east: east + step.east,
    north: north + step.north,
  });
  if (bar === null) return { at: at(pointOf(made.spots.at, spot)), leg: false };
  const [from, to] = [pointOf(made.bars.from, bar), pointOf(made.bars.to, bar)];
  const leg = barKindOf(made.bars.kind[bar] as number) !== 'short_rail';
  return { leg, at: at(leg ? from : from.map((one, i) => (one + (to[i] as number)) / 2)) };
}

/** Every table and every foot with its kilos. */
export function loadsSeen(
  { document, tables: placed }: Pick<PlanAsk, 'document' | 'tables'>,
  steel: SteelAsked,
): LoadsSeen {
  const { made, walkKg, byEngineer } = steel;
  const loads = loadsOf(steel);
  const weights = weightsOf(document, steel, loads);
  const foots = footsOf(steel);
  // A drawing reads every design on one picture: a foot goes there with its table.
  const placeOf = new Map(
    placed.map(({ row, number, roof }) => {
      const from = steel.madeAt.get(row.id) ?? row.at;
      const step = { east: row.at.east - from.east, north: row.at.north - from.north };
      return [row.id, { number, roof, step }];
    }),
  );
  const own = made.rows.map(({ rows }) => rows.map((id) => placeOf.get(id)).find(Boolean));
  const walks = made.rows.map(() => 0);
  const feet = steel.feet.flatMap((foot): FootLoaded[] => {
    const table = own[foot.row];
    const walk = walkKgAt(walkKg, foot.bar);
    walks[foot.row] = (walks[foot.row] ?? 0) + walk;
    if (table === undefined || byEngineer.includes(foot.row)) return [];
    const under = foot.bar === null ? undefined : foots.get(placeKeyOf(made.bars, foot.bar));
    return [
      {
        ...{ table: table.number, roof: table.roof, bar: foot.bar },
        ...placeOfFoot(steel, foot, table.step),
        ...{ kg: Math.round(foot.kg + walk), block: Math.round(foot.blockKg) },
        ...standsOn(under, foot.blockKg),
      },
    ];
  });
  const kilosOf = (i: number): TableLoaded['kilos'] => {
    const [row, load] = [made.rows[i], loads.get(i)];
    if (byEngineer.includes(i)) return 'by_engineer';
    if (row === undefined || load === undefined || madeNothing(made, row)) return 'no_steel';
    const perM2 = weights.get(row.frame);
    const [panels, steelKg, blocks, walk] = [
      load.panelsKg,
      load.steelKg,
      load.blockKg,
      walks[i] ?? 0,
    ].map(Math.round) as [number, number, number, number];
    const share = perM2 === undefined ? 0 : perM2 && Math.round(perM2 * load.planM2);
    const all = panels + steelKg + blocks + walk + (share ?? 0);
    return {
      ...{ panels, steel: steelKg, blocks, walks: walk, weights: share, all },
      planM2: load.planM2,
      panelKnown: load.panelKgKnown,
    };
  };
  const loaded = new Map<number, TableLoaded>();
  own.forEach((table, i) => {
    if (table === undefined) return;
    const { number, roof } = table;
    loaded.set(number, { number, roof, kilos: kilosOf(i) });
  });
  for (const { number, roof } of placed)
    if (!loaded.has(number)) loaded.set(number, { number, roof, kilos: 'no_steel' });
  return { tables: [...loaded.values()].sort((a, b) => a.number - b.number), feet };
}
