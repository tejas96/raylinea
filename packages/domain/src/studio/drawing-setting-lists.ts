import type { Coordinate } from '../format/areas';
import { DRAWING_COLUMN } from './drawing-frame';
import { tablesSaid } from './drawing-loads-plan';
import type { Spot } from './drawing-marks';
import { boxDrawn } from './drawing-pen';
import type { PlanAsk } from './drawing-plan';
import { endSign } from './drawing-setting-posts';
import { FIELD_OFF_M, type FieldRow, type FieldSeen, type Span } from './drawing-setting-seen';
import { powerSaid } from './drawing-system';
import {
  type Block,
  type Fact,
  factsBlock,
  type Grid,
  legendBlock,
  notesBlock,
} from './drawing-tables';
import { type Across, offSquare, startMark } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { coordinateOf, type GroundPoint } from './ground';
import { panelsIn } from './panel-rows';
import { utmOf, utmScaleAt, utmZoneAt } from './site-utm';

/** The points of a setting-out plan with their east and north, and what a surveyor checks first. */

export interface SettingPoint {
  readonly name: string;
  readonly at: Across;
  /** Which row it is an end of, from 1, and which end; `null`: a corner of the field. */
  readonly end: { readonly row: number; readonly last: boolean } | null;
}

/** The corners of the field, then the two ends of each row; a row with one post has one point. */
export function pointsOf({
  field,
  rows,
}: Pick<FieldSeen, 'field' | 'rows'>): readonly SettingPoint[] {
  const { right, up } = field;
  const corners = [
    ['A', { right: right[0], up: up[0] }],
    ['B', { right: right[1], up: up[0] }],
    ['C', { right: right[1], up: up[1] }],
    ['D', { right: right[0], up: up[1] }],
  ] as const;
  const ends = rows.flatMap(({ ends: [from, to] }: FieldRow, i): readonly SettingPoint[] => {
    const one = Math.hypot(to.right - from.right, to.up - from.up) < 0.01;
    return (one ? [from] : [from, to]).map((at, k) => ({
      ...{ name: `R${i + 1}-${k + 1}`, at, end: { row: i + 1, last: k === 1 } },
    }));
  });
  return [...corners.map(([name, at]) => ({ name, at, end: null })), ...ends];
}

export interface PointsAsk {
  /** `null`: nobody set where the site is. */
  readonly pin: Coordinate | null;
  readonly groundAt: (at: Across) => GroundPoint;
}

/** Each point's place: on the map where the site has a pin, else from the corner A. */
export function pointsGrid(
  points: readonly SettingPoint[],
  { pin, groundAt }: PointsAsk,
  { steel }: DrawingWords,
): Grid {
  const { points: says } = steel.setting;
  const zone = pin === null ? null : utmZoneAt(pin);
  const [corner] = points;
  const placeOf = (at: Across): readonly [number, number] => {
    if (pin === null || zone === null)
      return [at.right - (corner?.at.right ?? 0), at.up - (corner?.at.up ?? 0)];
    const { easting, northing } = utmOf(coordinateOf(pin, groundAt(at)), zone);
    return [easting, northing];
  };
  return {
    title: says.title,
    columns: [
      { head: says.name, share: 0.7, side: 'start', bold: true },
      { head: pin === null ? says.right : says.east, share: 1, side: 'end' },
      { head: pin === null ? says.up : says.north, share: 1.1, side: 'end' },
    ],
    rows: points.map(({ name, at }) => [name, ...placeOf(at).map(says.metres)]),
  };
}

export function fieldFacts(
  { document }: Pick<PlanAsk, 'document'>,
  { field, posts, rowToRow, tableToTable }: FieldSeen,
  { pin, many }: Pick<PointsAsk, 'pin'> & { readonly many: number },
  words: DrawingWords,
): Block {
  const { setting } = words.steel;
  const { site } = setting;
  const wide = field.right[1] - field.right[0];
  const deep = field.up[1] - field.up[0];
  const panels = (document.panels?.rows ?? []).reduce((sum, row) => sum + panelsIn(row), 0);
  const span = (name: string, of: Span): readonly Fact[] => {
    if (of === null) return [];
    const [least, most] = of.map(words.length) as [string, string];
    const unit = words.lengthUnit(of[1]);
    return [[name, least === most ? unit : words.steel.span(least, unit)]];
  };
  return factsBlock(site.title, [
    [site.system, pin === null ? site.fromA : site.utm(utmZoneAt(pin))],
    [site.field, words.steel.loads.under.size(wide, deep)],
    [site.tables, `${words.count(many)}, ${words.count(posts.length)}`],
    [site.panels, `${words.count(panels)}, ${powerSaid(document, words)}`],
    [site.across, words.lengthUnit(Math.hypot(wide, deep))],
    ...span(site.rowToRow, rowToRow),
    ...span(site.tableToTable, tableToTable),
  ]);
}

export const settingLegend = (posts: boolean, { legend, steel }: DrawingWords): Block => {
  const { legend: says } = steel.setting;
  const middle = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }): Spot => [
    x + w / 2,
    y + h / 2,
  ];
  return legendBlock(legend, [
    { says: says.corner, drawn: (room) => startMark(middle(room)) },
    { says: posts ? says.end : says.endBare, drawn: (room) => endSign(middle(room)) },
    ...(posts
      ? [
          {
            says: says.post,
            drawn: (room: Parameters<typeof middle>[0]) => {
              const [x, y] = middle(room);
              const at = { x: x - 0.7, y: y - 0.7, w: 1.4, h: 1.4 };
              return [boxDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, at)];
            },
          },
        ]
      : []),
  ]);
};

export interface NotesAsk extends Pick<PointsAsk, 'pin'> {
  readonly upDeg: number;
  /** The plant is too large for the low voltage. */
  readonly transformer: boolean;
}

export function settingNotes({ bare, posts }: FieldSeen, of: NotesAsk, words: DrawingWords): Block {
  const { notes } = words.steel.setting;
  const off = Math.abs(offSquare(of.upDeg));
  return notesBlock(
    words.notes,
    [
      of.pin === null ? notes.design : notes.map,
      notes.pegs,
      notes.diagonals,
      notes.corners(FIELD_OFF_M),
      ...(of.pin === null ? [notes.noPin] : [notes.tool, notes.grid(utmScaleAt(of.pin) - 1)]),
      ...(posts.length === 0
        ? [notes.noSteel]
        : bare.length === 0
          ? []
          : [notes.bare(tablesSaid(bare, words))]),
      ...(of.transformer ? [notes.highVoltage] : []),
      ...(off < 0.1 ? [] : [words.offNorth(off)]),
    ],
    DRAWING_COLUMN.w,
  );
}
