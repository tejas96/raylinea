import type { StudioDocument } from './document';
import { nameOf } from './drawing-parts';
import { grouped } from './grouped';
import { turnInRange } from './own-picture-acts';
import type { GlassFace } from './program-glass';
import type { InverterSheet, PanelSheet } from './program-numbers';
import { endsOnBox, type WiredString } from './wiring';
import { isSmall, unitsUnder } from './wiring-lines';
import { type PanelAt, panelsOfRuns } from './wiring-runs';

/** A design as a person types it into PVsyst: the planes that its glass lies in, and its sub-arrays. */

/** A way that glass looks, to a whole degree. */
export interface GlassPlane {
  readonly tiltDeg: number;
  /** From north, over east. */
  readonly facingDeg: number;
}

export interface PlaneRead extends GlassPlane {
  readonly tables: readonly number[];
  readonly panels: number;
  readonly kwp: number;
}

/** Strings that PVsyst has as one sub-array: of one panel, on one inverter model, in the same plane or planes, and of one length. */
export interface SubArray {
  readonly panel: string;
  readonly inverter: string;
  /** More than one: the strings go over from one plane to another. */
  readonly planes: readonly GlassPlane[];
  readonly inSeries: number;
  /** Each panel of a small inverter works alone, so each is one. */
  readonly strings: number;
  /** On how many inverters, and on how many of their inputs; of small inverters, how many there are. */
  readonly on:
    | { readonly of: 'boxes'; readonly boxes: number; readonly inputs: number }
    | { readonly of: 'units'; readonly units: number };
}

export interface ArraysRead {
  readonly planes: readonly PlaneRead[];
  readonly arrays: readonly SubArray[];
  /** How many inverters the strings are on, where one of them is in more than one sub-array; else `null`. */
  readonly shared: number | null;
  /** The panels that are on no string. */
  readonly loose: number;
}

const FULL_TURN = 360;
const W_PER_KW = 1000;

const planeOf = ({ tiltDeg, facingDeg }: GlassPlane): GlassPlane => {
  const tilt = Math.round(tiltDeg);
  return { tiltDeg: tilt, facingDeg: tilt === 0 ? 0 : Math.round(facingDeg) % FULL_TURN };
};
const planeKey = ({ tiltDeg, facingDeg }: GlassPlane): string => `${tiltDeg}|${facingDeg}`;

function planesOf(
  glass: readonly GlassFace[],
  watts: ReadonlyMap<string, number>,
): readonly PlaneRead[] {
  return [...grouped(glass, (face) => planeKey(planeOf(face))).values()].map((faces) => ({
    ...planeOf(faces[0] as GlassFace),
    tables: [...new Set(faces.map(({ table }) => table))],
    panels: faces.reduce((sum, { panels }) => sum + panels, 0),
    kwp:
      faces.reduce((sum, { row, panels }) => sum + panels * (watts.get(row.kind) ?? 0), 0) /
      W_PER_KW,
  }));
}

/** One string, or the panels of a line of small inverters that are alike, as their sub-array has them. */
interface StringRead extends Pick<SubArray, 'panel' | 'inverter' | 'planes' | 'inSeries'> {
  readonly to: WiredString['to'];
  readonly panels: number;
  /** `null`: on an inverter that has strings. */
  readonly units: number | null;
}

type Wired = Pick<StudioDocument, 'panels' | 'wiring'>;

function stringsRead(
  { panels, wiring }: Wired,
  glass: readonly GlassFace[],
  names: ReadonlyMap<string, string>,
): readonly StringRead[] {
  const { boxes = [], models = [], strings = [] } = wiring ?? {};
  const byRow = new Map((panels?.rows ?? []).map((row) => [row.id, row]));
  const planeOn = new Map(glass.map((face) => [`${face.row.id}|${face.side}`, planeOf(face)]));
  const modelOf = ({ to }: WiredString): string | undefined =>
    endsOnBox(to) ? boxes.find(({ id }) => id === to.box)?.model : to.line;
  const planeAt = ({ row, cell }: PanelAt): readonly GlassPlane[] => {
    const at = byRow.get(row);
    const plane = at && planeOn.get(`${row}|${Math.floor(cell / (at.across * at.up))}`);
    return plane === undefined ? [] : [plane];
  };
  const panelOf = ({ row }: PanelAt): string => names.get(byRow.get(row)?.kind ?? '') ?? '';
  return strings.flatMap((string): readonly StringRead[] => {
    const { to, runs } = string;
    const model = models.find(({ id }) => id === modelOf(string));
    if (model === undefined) return [];
    const { spec } = model;
    const at = panelsOfRuns(runs);
    const readOf = (held: readonly PanelAt[]): StringRead => {
      const planes = new Map(held.flatMap(planeAt).map((plane) => [planeKey(plane), plane]));
      return {
        ...{ to, panels: held.length, inverter: names.get(model.id) ?? '' },
        panel: [...new Set(held.map(panelOf))].join(', '),
        // From whichever end a string is walked, its planes are the same.
        planes: [...planes].sort(([a], [b]) => a.localeCompare(b)).map(([, plane]) => plane),
        inSeries: isSmall(spec) ? 1 : held.length,
        units: isSmall(spec) ? unitsUnder(spec, held) : null,
      };
    };
    if (!isSmall(spec)) return [readOf(at)];
    const alike = grouped(at, (panel) => [panelOf(panel), ...planeAt(panel).map(planeKey)].join());
    return [...alike.values()].map(readOf);
  });
}

const boxesOf = (read: readonly StringRead[]): readonly string[] => [
  ...new Set(read.flatMap(({ to }) => (endsOnBox(to) ? [to.box] : []))),
];

function subArrayOf(held: readonly StringRead[]): SubArray {
  const { panel, inverter, planes, inSeries, units } = held[0] as StringRead;
  const sum = (of: (each: StringRead) => number) => held.reduce((all, each) => all + of(each), 0);
  const alike = { panel, inverter, planes, inSeries };
  if (units !== null)
    return {
      ...{ ...alike, strings: sum(({ panels }) => panels) },
      on: { of: 'units', units: sum((each) => each.units ?? 0) },
    };
  const inputs = held.flatMap(({ to }) => (endsOnBox(to) ? [`${to.box}|${to.input}`] : []));
  return {
    ...{ ...alike, strings: held.length },
    on: { of: 'boxes', boxes: boxesOf(held).length, inputs: new Set(inputs).size },
  };
}

/** `sheets`: the models of the design by the names that their files have. */
export function arraysOf(
  document: Wired,
  glass: readonly GlassFace[],
  sheets: readonly (PanelSheet | InverterSheet)[],
): ArraysRead {
  const names = new Map(sheets.flatMap((sheet) => sheet.ids.map((id) => [id, nameOf(sheet)])));
  const watts = new Map(
    sheets.flatMap((sheet) =>
      sheet.of === 'panel' ? sheet.ids.map((id) => [id, sheet.numbers.watt] as const) : [],
    ),
  );
  const read = stringsRead(document, glass, names);
  const alike = grouped(read, ({ panel, inverter, planes, inSeries }) =>
    JSON.stringify([panel, inverter, planes.map(planeKey), inSeries]),
  );
  const arrays = [...alike.values()].map(subArrayOf);
  const boxes = boxesOf(read).length;
  const counted = arrays.reduce((sum, { on }) => sum + (on.of === 'boxes' ? on.boxes : 0), 0);
  const all = glass.reduce((sum, { panels }) => sum + panels, 0);
  const wired = new Set(
    (document.wiring?.strings ?? []).flatMap(({ runs }) =>
      panelsOfRuns(runs).map(({ row, cell }) => `${row}|${cell}`),
    ),
  );
  return {
    ...{ planes: planesOf(glass, watts), arrays },
    shared: counted > boxes ? boxes : null,
    loose: Math.max(0, all - wired.size),
  };
}

/**
 * A compass way as PVsyst has it: from south in the north of the world and from north in its south, west is more than
 * nothing and east is less.
 */
export const pvsystAzimuth = (facingDeg: number, latitude: number): number =>
  turnInRange(latitude >= 0 ? facingDeg - FULL_TURN / 2 : -facingDeg);
