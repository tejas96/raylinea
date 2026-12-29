import type { CableWay } from './cables';
import type { CableGoes } from './drawing-electric';
import type { TablePlaced } from './drawing-placed';
import type { WiringPlaces } from './drawing-read';
import type { GroundPoint } from './ground';
import { simplifiedRun } from './outline-corners';
import { filledCells } from './panel-rows';
import type { WiredAsk } from './wiring-parts';
import { panelKey } from './wiring-runs';
import { plusIsFirst, type StringRead } from './wiring-string-reads';

/** The strings of a design as their drawing places them: through which panels each goes, and its cables. */

export interface PanelSpot {
  readonly roof: number;
  readonly ring: readonly GroundPoint[];
  readonly at: GroundPoint;
}

export type StringEnd = 'plus' | 'minus' | 'line';

/** What the cables of a string end at. */
export type StringGoes = Extract<CableGoes, { readonly from: 'string' }>;

export interface StringPlaced {
  readonly read: StringRead;
  readonly goes: StringGoes;
  /** In the order the current walks them. */
  readonly panels: readonly PanelSpot[];
  /** From the middle of its first panel to that of its last. */
  readonly path: readonly GroundPoint[];
  /** Between two of its rows no way was found: a straight line stands there. */
  readonly guessed: boolean;
  /** Its two ends, each with its cable to what it ends at; one of a line of small inverters. No way: no cable. */
  readonly ends: readonly {
    readonly end: StringEnd;
    readonly at: GroundPoint;
    readonly way: readonly GroundPoint[];
  }[];
}

const amid = (ring: readonly GroundPoint[]): GroundPoint => ({
  east: ring.reduce((sum, { east }) => sum + east, 0) / ring.length,
  north: ring.reduce((sum, { north }) => sum + north, 0) / ring.length,
});
const far = (a: GroundPoint | undefined, b: GroundPoint): number =>
  a === undefined ? Number.POSITIVE_INFINITY : Math.hypot(a.east - b.east, a.north - b.north);

/** Every panel by its key, where it stands. */
export const panelSpotsOf = (tables: readonly TablePlaced[]): ReadonlyMap<string, PanelSpot> =>
  new Map(
    tables.flatMap(({ row, roof, panels }) =>
      filledCells(row).flatMap((cell, i): (readonly [string, PanelSpot])[] => {
        const ring = panels[i];
        return ring === undefined
          ? []
          : [[panelKey({ row: row.id, cell }), { roof, ring, at: amid(ring) }]];
      }),
    ),
  );

/** A cable starts at the middle of its panel: nearer than this it is that panel's. */
const AT_PANEL_M = 0.6;

/** Two panels nearer than this stand beside each other, across a gap between two tables. */
const BESIDE_M = 2.5;
/** Of a cable between two rows, a turn smaller than this is drawn straight: how it goes down a leg is not this sheet's. */
const JUMP_STRAIGHT_M = 0.25;

/** Through its panels: a cable between two rows on its own way, all else from middle to middle. */
function pathOf(
  panels: readonly PanelSpot[],
  jumps: readonly (readonly GroundPoint[])[],
): readonly GroundPoint[] {
  const left = [...jumps];
  return panels.flatMap(({ at }, i) => {
    const next = panels[i + 1];
    const mine =
      next === undefined
        ? -1
        : left.findIndex(
            (way) => far(way[0], at) < AT_PANEL_M && far(way.at(-1), next.at) < AT_PANEL_M,
          );
    if (mine < 0) return [at];
    const [way = []] = left.splice(mine, 1);
    if (far(next?.at, at) < BESIDE_M) return [at];
    return simplifiedRun([at, ...way.slice(1, -1), next?.at ?? at], JUMP_STRAIGHT_M).slice(0, -1);
  });
}

/** The strings whose panels have a place, with their cables where the design is read. */
export function stringsPlaced(
  { read, cables }: Pick<WiredAsk, 'read' | 'cables'>,
  goes: ReadonlyMap<number, StringGoes>,
  spots: ReadonlyMap<string, PanelSpot>,
  { pathOf: onPlan }: Pick<WiringPlaces, 'pathOf'>,
): readonly StringPlaced[] {
  const laid = new Map(cables.strings.map((cable) => [cable.string, cable]));
  return read.strings.flatMap((string): StringPlaced[] => {
    const goesTo = goes.get(string.nth);
    const panels = string.panels.flatMap((panel) => spots.get(panelKey(panel)) ?? []);
    const [first, last] = [panels[0], panels.at(-1)];
    if (goesTo === undefined || first === undefined || last === undefined) return [];
    const cable = laid.get(string.string.id);
    const wayOf = (way: CableWay | undefined) => (way === undefined ? [] : onPlan(way));
    const ways = [wayOf(cable?.ends[0]), wayOf(cable?.ends[1])] as const;
    const jumps = (cable?.jumps ?? []).map(wayOf);
    const both = plusIsFirst(string) ? (['plus', 'minus'] as const) : (['minus', 'plus'] as const);
    // The one cable of a line goes down at the end that is nearer.
    const near = far(ways[0][0], last.at) < far(ways[0][0], first.at) ? last : first;
    return [
      {
        ...{ read: string, goes: goesTo, panels, path: pathOf(panels, jumps) },
        guessed: (cable?.jumpsLost ?? 0) > 0,
        ends:
          string.box === null
            ? [{ end: 'line', at: near.at, way: ways[0] }]
            : [
                { end: both[0], at: first.at, way: ways[0] },
                { end: both[1], at: last.at, way: ways[1] },
              ],
      },
    ];
  });
}

/** The panels on no string, and those a person left out, where they stand. */
export const panelsFree = (
  { read }: Pick<WiredAsk, 'read'>,
  spots: ReadonlyMap<string, PanelSpot>,
): readonly PanelSpot[] =>
  [...read.free, ...read.leftOut].flatMap((panel) => spots.get(panelKey(panel)) ?? []);

/** The panels with one part under them: an optimiser. */
export const optimisedSpots = (
  under: ReadonlySet<string>,
  spots: ReadonlyMap<string, PanelSpot>,
): ReadonlySet<PanelSpot> => new Set([...under].flatMap((key) => spots.get(key) ?? []));

/** How many panels share one small inverter, by the line. */
export const unitOf = ({ wiring }: Pick<WiredAsk, 'wiring'>, { string }: StringRead): number => {
  const { to } = string;
  if (!('line' in to)) return 1;
  const spec = wiring.models.find(({ id }) => id === to.line)?.spec;
  return spec?.kind === 'micro_inverter' ? Math.max(1, spec.panels ?? 1) : 1;
};
