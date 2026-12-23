import {
  cellPlace,
  cellsOf,
  compassOf,
  type ModelPoint,
  type PanelRow,
  type RowEnd,
  type RowHand,
  type RowLay,
  rowLayOf,
} from '@raylinea/domain';
import { type HandReady, rowDistancesOf, rowEndFits } from '@raylinea/domain/studio-kernel';
import type { PanelRowShown } from './panel-row-shown';
import type { ModelLine, RowGrip, RowInScene, RowSpot } from './row-hand-view';

/** What the scene draws round the row in hand, from the row as it stands now. */

/** A handle stands this far past the row, in metres: clear of the panels it changes. */
const HANDLE_OUT_M = 0.55;
const KNOB_OUT_M = 0.95;

/** Every place of a row's table in the model: from its middle, along the row and up its tilt. */
interface TableOf {
  readonly wideM: number;
  readonly deepM: number;
  readonly point: (alongM: number, upM: number) => ModelPoint;
}

/** Each side's table, read off one of its panels; a side with none is not drawn. */
function tablesOf(shown: PanelRowShown, lay: RowLay): readonly TableOf[] {
  const deep = lay.tiers * lay.size.upM + (lay.tiers - 1) * lay.gapM;
  return shown.model.sides.flatMap((side, index): TableOf[] => {
    const panel = shown.model.panels.find((each) => each.side === index);
    if (panel === undefined) return [];
    const place = cellPlace(lay, panel.cell);
    const { along, up } = side;
    return [
      {
        wideM: lay.wideM,
        deepM: deep,
        point: (alongM, upM) => {
          const [a, u] = [alongM - place.alongM, upM - place.upM];
          return {
            east: panel.at.east + along.east * a + up.east * u,
            north: panel.at.north + along.north * a + up.north * u,
            up: panel.at.up + along.up * a + up.up * u,
          };
        },
      },
    ];
  });
}

const boxOf = (table: TableOf, alongM: number, upM: number, wide: number, deep: number) => [
  table.point(alongM - wide / 2, upM - deep / 2),
  table.point(alongM + wide / 2, upM - deep / 2),
  table.point(alongM + wide / 2, upM + deep / 2),
  table.point(alongM - wide / 2, upM + deep / 2),
];

/** Each place of the row with its − or +, and the place past each end where one more column fits. */
function spotsOf(
  ready: HandReady,
  lay: RowLay,
  row: PanelRow,
  tables: readonly TableOf[],
): readonly RowSpot[] {
  const { alongM: wide, upM: deep } = lay.size;
  const out = new Set(row.out);
  const cells = Array.from({ length: cellsOf(row) }, (_, cell): RowSpot[] => {
    const { side, alongM, upM } = cellPlace(lay, cell);
    const table = tables[side];
    if (table === undefined) return [];
    const filled = !out.has(cell);
    return [
      {
        cell,
        // − stands on the panel's high edge, over its middle: between two panels it would be anybody's.
        at: table.point(alongM, filled ? upM + deep / 2 : upM),
        filled,
        corners: filled ? [] : boxOf(table, alongM, upM, wide, deep),
      },
    ];
  }).flat();
  const [table] = tables;
  const ends = (['first', 'last'] as const).flatMap((end): RowSpot[] => {
    if (table === undefined || !rowEndFits(ready, end)) return [];
    const by = lay.wideM / 2 + lay.gapM + wide / 2;
    const alongM = end === 'first' ? -by : by;
    return [
      {
        cell: end,
        at: table.point(alongM, 0),
        filled: false,
        corners: boxOf(table, alongM, 0, wide, table.deepM),
      },
    ];
  });
  return [...cells, ...ends];
}

/** Which marks stand round the row: none of its own while others are in hand with it. */
function showsOf({
  ready,
  hand,
  row,
  holds,
  editable,
}: {
  readonly ready: HandReady;
  readonly hand: RowHand;
  readonly row: PanelRow;
  readonly holds: RowGrip | null;
  readonly editable: boolean;
}) {
  const alone = editable && hand.others.length === 0;
  const rests = hand.mode === 'row';
  const free = alone && row.locked !== true && hand.mode !== 'panels';
  return {
    free,
    turns: free && rests && !ready.sloped && (holds === null || holds === 'turn'),
    measures: alone && (holds === 'move' || (holds === null && hand.measured && rests)),
  };
}

/** The row in hand with everything that stands round it. */
export function rowInSceneOf(input: {
  readonly ready: HandReady;
  readonly hand: RowHand;
  /** The row as the hand has it now, as the design keeps it and as the screen draws it. */
  readonly row: PanelRow;
  readonly shown: PanelRowShown;
  readonly holds: RowGrip | null;
  /** A reader's row has its outline alone. */
  readonly editable: boolean;
  readonly lines: readonly (readonly [
    { east: number; north: number },
    { east: number; north: number },
  ])[];
  /** From a place in the design to the same place in the model as it is drawn. */
  readonly toModel: (at: { east: number; north: number }) => ModelPoint;
  readonly stopAt: readonly { east: number; north: number }[] | null;
}): RowInScene {
  const { ready, hand, row, shown, holds, toModel } = input;
  // An end pulled out, or a number that slides, makes its table another than the one taken in hand.
  const lay = rowLayOf(row, ready.lay.size, ready.ground);
  const tables = tablesOf(shown, lay);
  const [front] = tables;
  const back = tables.at(-1);
  const { free, turns, measures } = showsOf(input);
  const end = (side: RowEnd): ModelLine | null => {
    const [edge, sign] = [lay.wideM / 2, side === 'first' ? -1 : 1];
    if (front === undefined) return null;
    return [front.point(sign * edge, 0), front.point(sign * (edge + HANDLE_OUT_M), 0)];
  };
  const [first, last] = [end('first'), end('last')];
  // Past its high edge; of a tent, past the second side's low edge, which looks the other way.
  const tent = tables.length > 1;
  const high = tent ? -1 : 1;
  const knobLine: ModelLine | null =
    back === undefined
      ? null
      : [
          back.point(0, high * (back.deepM / 2)),
          back.point(0, high * (back.deepM / 2 + KNOB_OUT_M)),
        ];
  return {
    row: shown,
    outline: tables.map((table) => boxOf(table, 0, 0, table.wideM, table.deepM)),
    ends:
      free && holds !== 'move' && holds !== 'turn' && first !== null && last !== null
        ? { first, last }
        : null,
    knob:
      turns && knobLine !== null
        ? { line: knobLine, turnDeg: Math.round(row.turnDeg), way: compassOf(row.turnDeg) }
        : null,
    distances: measures
      ? rowDistancesOf(ready.round, row.at).map(({ side, metres, from, to }) => ({
          ...{ side, metres },
          line: [toModel(from), toModel(to)] as ModelLine,
        }))
      : [],
    guides: input.lines.map(([from, to]): ModelLine => [toModel(from), toModel(to)]),
    spots: hand.mode === 'panels' && row.locked !== true ? spotsOf(ready, lay, row, tables) : [],
    stopAt: input.stopAt?.map(toModel) ?? null,
  };
}

/** The ground a row's panels cover on each of its sides, as one ring of it. */
export function rowOutline({ model, size }: PanelRowShown): readonly (readonly ModelPoint[])[] {
  return model.sides.flatMap(({ along, up }, index) => {
    const panels = model.panels.filter(({ side }) => side === index);
    const [first] = panels;
    if (first === undefined) return [];
    const on = (way: typeof along, at: ModelPoint) =>
      way.east * (at.east - first.at.east) +
      way.north * (at.north - first.at.north) +
      way.up * (at.up - first.at.up);
    const [as, us] = [panels.map(({ at }) => on(along, at)), panels.map(({ at }) => on(up, at))];
    const [a0, a1] = [Math.min(...as) - size.alongM / 2, Math.max(...as) + size.alongM / 2];
    const [u0, u1] = [Math.min(...us) - size.upM / 2, Math.max(...us) + size.upM / 2];
    const point = (a: number, u: number): ModelPoint => ({
      east: first.at.east + along.east * a + up.east * u,
      north: first.at.north + along.north * a + up.north * u,
      up: first.at.up + along.up * a + up.up * u,
    });
    return [[point(a0, u0), point(a1, u0), point(a1, u1), point(a0, u1)]];
  });
}
