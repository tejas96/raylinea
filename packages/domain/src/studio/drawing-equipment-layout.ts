import { cableSurfacesOf } from './cable-surfaces';
import { type BoxStands, type BuildAsk, boxesSaid, boxStandsOf, lowOf } from './drawing-boxes';
import type { StandsBefore } from './drawing-build-words';
import type { CableMarked } from './drawing-electric';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { marksBrief } from './drawing-line-room';
import type { DrawingMark, DrawingSheet, SheetMark } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { linesDrawn, marksOf, type Room } from './drawing-pen';
import { numbersSaid } from './drawing-plan';
import { standing, standsLegend, standsSheet } from './drawing-stands';
import {
  type Block,
  type Fact,
  factsBlock,
  type Grid,
  type GridCell,
  gridBlock,
  gridRowsIn,
  legendBlock,
  notesBlock,
  stackHigh,
  stackOf,
} from './drawing-tables';
import { letterOf } from './drawing-things';
import { scaleBar } from './drawing-view';
import { type Named, WALLS, wallSheets } from './drawing-wall-sheets';
import { CABLE_INKS, wallDrawn } from './drawing-wall-view';
import { cableLines, type WallSeen, wallsSeen } from './drawing-walls';
import type { DrawingWords } from './drawing-words';
import { roofNameOf } from './roof-names';
import { BOX_FRONT_M } from './wiring-things';

/** E-04, the equipment layout: each wall that carries a box, from before it, and the boxes that stand on their own. */

/** Boxes of one kind, one size and one height, in one row of the list. */
function boxesGrid(
  boxes: readonly BoxStands[],
  { electric, place: words, length }: DrawingWords,
): Grid {
  const { title, heads, noPlace } = electric.build.equipment.boxes;
  const rows = new Map<string, { readonly of: BoxStands[]; readonly cells: readonly GridCell[] }>();
  for (const box of boxes) {
    const { wideM, highM } = box.size;
    const { place } = box;
    const lowM = place === null ? 0 : lowOf(place, box.size);
    const cells: readonly GridCell[] = [
      words.size(length(wideM), length(highM)),
      ...(place === null ? ['', { warns: noPlace }] : [length(lowM), length(lowM + highM)]),
    ];
    const key = `${box.say(null)} ${JSON.stringify(cells)}`;
    const mine = rows.get(key) ?? { of: [], cells };
    mine.of.push(box);
    rows.set(key, mine);
  }
  return {
    title,
    columns: [
      { head: heads.box, share: 2.3, side: 'start', bold: true },
      { head: heads.size, share: 1.4, side: 'end' },
      { head: heads.low, share: 0.7, side: 'end' },
      { head: heads.top, share: 0.8, side: 'end' },
    ],
    rows: [...rows.values()].map(({ of, cells }) => {
      const nths = of.flatMap(({ nth }) => nth ?? []);
      const [first] = of;
      return [first?.say(nths.length === 0 ? null : numbersSaid(nths)) ?? '', ...cells];
    }),
  };
}

/** The pipe of each cable that lies on a wall: under each size its cables. */
function pipesBlock(cables: readonly CableMarked[], { electric }: DrawingWords): readonly Block[] {
  const by = new Map<string, number[]>();
  for (const { cable, pipe, mark } of cables) {
    if (cable === null || pipe === null) continue;
    const says = electric.cable.pipe(pipe);
    by.set(says, [...(by.get(says) ?? []), mark]);
  }
  const facts = [...by].map(([says, marks]): Fact => [says, marksBrief(marks, marks.length)]);
  return facts.length === 0 ? [] : [factsBlock(electric.build.equipment.pipes, facts)];
}

/** The most room that any of the inverters asks for round it. */
function freeBlock(
  boxes: readonly BoxStands[],
  { electric, lengthUnit }: DrawingWords,
): readonly Block[] {
  const sizes = boxes.filter(({ is }) => is === 'inverter').map(({ size }) => size);
  if (sizes.length === 0) return [];
  const { free } = electric.build.equipment;
  const most = (of: (size: BoxStands['size']) => number) => lengthUnit(Math.max(...sizes.map(of)));
  return [
    factsBlock(free.title, [
      [free.beside, most(({ sideM }) => sideM)],
      [free.above, most(({ aboveM }) => aboveM)],
      [free.below, most(({ belowM }) => belowM)],
      [free.front, lengthUnit(BOX_FRONT_M)],
    ]),
  ];
}

function cableLegend(walls: readonly WallSeen[], words: DrawingWords): readonly Block[] {
  const { legend } = words.electric.build.equipment;
  const kinds = (['dc', 'ac', 'earth'] as const).filter((kind) =>
    walls.some(({ cables }) => cables.some((cable) => cable.kind === kind)),
  );
  const line =
    (ink: Parameters<typeof linesDrawn>[0]) =>
    ({ x, y, w, h }: Room): readonly DrawingMark[] => [
      linesDrawn(ink, 0.6, [
        [
          [x, y + h / 2],
          [x + w, y + h / 2],
        ],
      ]),
    ];
  if (kinds.length === 0) return [];
  return [
    legendBlock(
      words.legend,
      kinds.map((kind) => ({ says: legend[kind], drawn: line(CABLE_INKS[kind]) })),
    ),
  ];
}

function notesOf(
  boxes: readonly BoxStands[],
  walls: readonly WallSeen[],
  words: DrawingWords,
): Block {
  const { notes } = words.electric.build.equipment;
  const ours = boxesSaid(boxes.filter((box) => box.ours));
  return notesBlock(
    words.notes,
    [
      words.unit,
      ...(walls.length === 0 ? [] : [notes.heights]),
      ...(walls.some(({ cables }) => cables.length > 0) ? [notes.cables] : []),
      ...(ours.length === 0 ? [] : [notes.ours(ours)]),
      ...(walls.some(({ inside }) => inside) ? [notes.room] : []),
    ],
    DRAWING_COLUMN.w,
  );
}

/** The column of a sheet; a list with no room there goes to a sheet of its own. */
function columnOf(grids: readonly Grid[], blocks: readonly Block[]) {
  const here: Block[] = [];
  const more: Grid[] = [];
  for (const grid of grids) {
    const free = DRAWING_COLUMN.h - stackHigh([...here, ...blocks]) - 6;
    if (grid.rows.length <= gridRowsIn(free)) here.push(gridBlock(grid));
    else more.push(grid);
  }
  return { marks: stackOf([...here, ...blocks], DRAWING_COLUMN), more };
}

/** The equipment layout, on as many sheets as its walls take; none where the wiring has no box. */
export function equipmentLayout(ask: BuildAsk, words: DrawingWords): readonly DrawingSheet[] {
  const { plan, upDeg, places, wired, cables } = ask;
  const { document, scene } = plan;
  const boxes = boxStandsOf(ask, words);
  if (boxes.length === 0) return [];
  const lines = cableLines(wired, cables, places.pathOf);
  const { walls, gone } = wallsSeen(cableSurfacesOf(document, scene), boxes, lines);
  const named = walls.map((wall, i): Named => {
    const name = wall.floor === null ? null : roofNameOf(document, wall.floor.roof);
    const outside: StandsBefore = name === null ? 'ground' : { roof: words.roof(name) };
    return { ...wall, named: { letter: letterOf(i), on: wall.inside ? 'room' : outside } };
  });
  // A box whose wall is gone has no place any more.
  const all = boxes.map((box) => (gone.includes(box) ? { ...box, place: null } : box));
  const unplaced = all.filter(({ place }) => place === null);
  const stands = standing(all);
  const sheets = wallSheets(named, words).map(({ scale, on }, i) => {
    const mine = on.flatMap((wall) => wall.boxes.map(({ box }) => box));
    const marks: readonly SheetMark[] = on.flatMap((wall) =>
      wallDrawn(wall, { ...wall.named, x: wall.x, y: wall.y, scale }, words),
    );
    const lying = new Set(on.flatMap((wall) => wall.cables.flatMap(({ mark }) => mark ?? [])));
    return {
      ...{ marks, scale },
      column: columnOf(
        [
          boxesGrid(
            all.filter((box) => mine.includes(box) || (i === 0 && unplaced.includes(box))),
            words,
          ),
        ],
        [
          ...pipesBlock(
            cables.filter(({ mark }) => lying.has(mark)),
            words,
          ),
          ...freeBlock(mine, words),
          ...cableLegend(on, words),
          notesOf(mine, on, words),
        ],
      ),
    };
  });
  const bar = [WALLS.x + WALLS.w, DRAWING_BODY.y + DRAWING_BODY.h - 12] as const;
  const wallPages = sheets.map(({ marks, scale, column }): DrawingSheet => {
    const k = 1000 / scale;
    return {
      code: 'E-04',
      page: [...marksOf('scale', scaleBar({ scale, k }, bar, words)), ...column.marks],
      views: [
        // A wall from before it lies on no ground: the view has its scale alone.
        { scale, upDeg: 0, at: [WALLS.x, WALLS.y], ground: { east: 0, north: 0 }, marks },
      ],
    };
  });
  const more = sheets.flatMap(({ column }) => column.more);
  if (stands.length === 0 && wallPages.length > 0)
    return [...wallPages, ...furtherSheets('E-04', more, 3)];
  if (stands.length === 0) {
    const { marks, more: rest } = columnOf([boxesGrid(all, words)], [notesOf(all, [], words)]);
    return [{ code: 'E-04', page: marks, views: [] }, ...furtherSheets('E-04', rest, 3)];
  }
  const { sheet, where } = standsSheet({ plan, upDeg }, stands, words);
  const listed = wallPages.length === 0 ? [...stands, ...unplaced] : stands;
  const column = columnOf(
    [where, boxesGrid(listed, words)],
    [...freeBlock(stands, words), standsLegend(plan, words), notesOf(stands, [], words)],
  );
  return [
    ...wallPages,
    { ...sheet, page: [...sheet.page, ...column.marks] },
    ...furtherSheets('E-04', [...more, ...column.more], 3),
  ];
}
