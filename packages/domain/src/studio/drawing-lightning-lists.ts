import type { BuildAsk } from './drawing-boxes';
import { DRAWING_COLUMN } from './drawing-frame';
import { rodsSaid } from './drawing-house-heights';
import type { LightningSeen, RodSeen } from './drawing-lightning-seen';
import type { DrawingMark } from './drawing-marks';
import { linesDrawn, type Room } from './drawing-pen';
import { laSign, pitSign } from './drawing-pit';
import { guardRow } from './drawing-plan';
import { type Block, factsBlock, type Grid, legendBlock, notesBlock } from './drawing-tables';
import { type Across, startMark, type ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { insideRings } from './panel-quads';
import { ROD_KEEPS_M } from './panel-rods';

/** What stands beside the LA drawing: the place of each LA, its strips, and what the marks are. */

/** The things higher than every LA are said by their names, so many at most. */
const OVER_MAX = 5;

/** Each LA: what it stands on, how high, and where from the mark on the plan. */
export function lightningGrid(
  { rods }: LightningSeen,
  place: ViewPlace,
  from: Across,
  { electric, length, layout }: DrawingWords,
): Grid {
  const { list, on } = electric.build.lightning;
  const { heads } = list;
  return {
    title: list.title,
    columns: [
      { head: heads.la, share: 0.8, side: 'start', bold: true },
      { head: heads.on, share: 1.6, side: 'start' },
      { head: heads.rod, share: 0.9, side: 'end' },
      { head: heads.top, share: 0.9, side: 'end' },
      { head: heads.right, share: 0.9, side: 'end' },
      { head: heads.up, share: 0.9, side: 'end' },
    ],
    rows: rods.map(({ says, roof, highM, topM, at }) => {
      const { right, up } = place.across(at);
      return [
        ...[says, on(roof), length(highM), length(topM)],
        ...[layout.over(right - from.right), layout.over(up - from.up)],
      ];
    }),
  };
}

export function lightningFacts(
  { wired, cables }: BuildAsk,
  { rods, pit }: LightningSeen,
  { electric, count, lengthUnit }: DrawingWords,
): Block {
  const { facts } = electric.build.lightning;
  const strip = cables.find(({ goes }) => goes.from === 'earth' && goes.part === 'lightning');
  const metres = strip?.metres ?? null;
  return factsBlock(facts.title, [
    [facts.many, count(rods.length)],
    ...(strip === undefined || metres === null
      ? []
      : ([
          [facts.strip, `${electric.cable.size(strip.made)}, ${electric.cable.metres(metres)}`],
          [facts.saddles, facts.each(lengthUnit(wired.facts.conduit.heldEveryM))],
          [facts.link, facts.high(lengthUnit(wired.facts.earth.testLinkM))],
        ] as const)),
    ...(pit === null ? [] : ([[facts.pit, count(pit)]] as const)),
  ]);
}

export function lightningLegend(
  { ways, pits }: LightningSeen,
  has: { readonly behind: boolean; readonly guards: boolean },
  { legend, layout, electric }: DrawingWords,
): Block {
  const words = electric.build.lightning.legend;
  const amid = ({ x, y, w, h }: Room) => [x + w / 2, y + h / 2] as const;
  const line =
    (wide: number, dashed: boolean) =>
    ({ x, y, w, h }: Room): readonly DrawingMark[] => [
      linesDrawn(
        'sun',
        wide,
        [
          [
            [x, y + h / 2],
            [x + w, y + h / 2],
          ],
        ],
        dashed,
      ),
    ];
  return legendBlock(legend, [
    { says: words.la, drawn: (room) => [laSign(amid(room))] },
    ...(ways.length === 0 ? [] : [{ says: words.strip, drawn: line(0.9, false) }]),
    ...(has.behind ? [{ says: words.behind, drawn: line(0.6, true) }] : []),
    ...(pits.length === 0
      ? []
      : [
          {
            says: words.pit,
            drawn: (room: Room) => pitSign(1, amid(room)),
          },
        ]),
    { says: layout.mark, drawn: (room) => startMark(amid(room)) },
    ...(has.guards ? [guardRow(layout.guard)] : []),
  ]);
}

export function lightningNotes(
  { plan }: BuildAsk,
  { rods, ways, over, left }: LightningSeen,
  words: DrawingWords,
): Block {
  const { notes, moreHeights } = words.electric.build.lightning;
  const [cut, one] = [0, 1].map((many) => rods.filter((rod) => rod.ways === many));
  const said = (mine: readonly RodSeen[] = [], says: (names: string) => string) =>
    mine.length === 0 ? [] : [says(rodsSaid(mine, words))];
  const atTable = rods.some(({ at }) => plan.tables.some(({ ring }) => insideRings(at, [ring])));
  const names = [...new Set(over)];
  return notesBlock(
    words.notes,
    [
      words.unit,
      notes.zone,
      ...(names.length === 0
        ? []
        : [notes.over(names.slice(0, OVER_MAX), Math.max(0, names.length - OVER_MAX))]),
      ...said(cut, notes.noWay),
      ...said(one, notes.oneWay),
      ...(atTable ? [notes.mms] : []),
      ...(rods.every((rod) => rod.ways > 1) ? [notes.ways] : []),
      ...(ways.length === 0 ? [] : [notes.apart(words.lengthUnit(ROD_KEEPS_M))]),
      ...(left > 0 ? [moreHeights(left)] : []),
    ],
    DRAWING_COLUMN.w,
  );
}
