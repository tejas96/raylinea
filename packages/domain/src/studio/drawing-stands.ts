import type { BoxStands } from './drawing-boxes';
import {
  asidesOf,
  equipmentBox,
  equipmentDrawn,
  namesHigh,
  type Standing,
  TOGETHER_M,
  together,
} from './drawing-equipment';
import { DRAWING_BODY } from './drawing-frame';
import { headingDrawn } from './drawing-heading';
import { sizeWithin } from './drawing-letters';
import type { DrawingMark, DrawingSheet, SheetMark, Spot } from './drawing-marks';
import { boxDrawn, linesDrawn, marksOf, type Room, shapesDrawn, wordsAmid } from './drawing-pen';
import { guardRow, guardsOn, type PlanAsk, planDrawn, planExtent } from './drawing-plan';
import { roomOf } from './drawing-room';
import { chainDrawn, type Length, leadersDrawn, lengthWays } from './drawing-sizes';
import { type Block, type Grid, legendBlock } from './drawing-tables';
import {
  acrossOf,
  type Extent,
  extentOf,
  northDrawn,
  ringOn,
  scaleBar,
  scaleFor,
  startMark,
  type ViewPlace,
  viewIn,
} from './drawing-view';
import type { DrawingWords } from './drawing-words';
import type { WirePlace } from './wiring';
import { groundOfBox, STAND_M } from './wiring-things';

/** The boxes that stand on a roof, on the ground or in a room: where, from above, and how high on their stands. */

type OnStand = BoxStands & { readonly place: Extract<WirePlace, { on: 'roof' | 'ground' }> };

const onStand = (box: BoxStands): box is OnStand =>
  box.place?.on === 'roof' || box.place?.on === 'ground';

export const standing = (boxes: readonly BoxStands[]): readonly OnStand[] => boxes.filter(onStand);

/** For the pictures of the stands, at the right of the plan. */
const SIDE_W = 74;
const TOP = 20;
const PLAN: Room = {
  ...{ x: DRAWING_BODY.x + 44, y: DRAWING_BODY.y + TOP + 14 },
  ...{ w: DRAWING_BODY.w - SIDE_W - 88, h: DRAWING_BODY.h - TOP - 52 },
};
const UNDER = DRAWING_BODY.y + DRAWING_BODY.h - PLAN.y - PLAN.h;
/** A box smaller than this on the paper is drawn as a sign. */
const SEEN = 3;
const NAMES_MAX = 14;
const SITE_M = 10_000;

/** The boxes with their names, those of one kind that stand together by one. */
function namesOf(boxes: readonly OnStand[]): readonly Standing[] {
  const kinds = new Map<BoxStands['say'], OnStand[]>();
  for (const box of boxes) kinds.set(box.say, [...(kinds.get(box.say) ?? []), box]);
  const named = (nearM: number) =>
    [...kinds].flatMap(([say, all]) => {
      const last = Math.max(1, ...all.map(({ nth }) => nth ?? 1));
      // Each at the place of its number: some of its kind may hang on a wall.
      const places = Array.from(
        { length: last },
        (_, i) => all.find(({ nth }) => (nth ?? 1) === i + 1)?.place ?? null,
      );
      const plain = all.every(({ nth }) => nth === null);
      return together({ places, say: (numbers) => say(plain ? null : (numbers ?? '1')) }, nearM);
    });
  let nearM = TOGETHER_M;
  while (named(nearM).length > NAMES_MAX && nearM < SITE_M) nearM *= 2;
  return named(nearM);
}

/** Each box as large as it is, with a line at the side it opens; as a sign where that would be a dot. */
function boxesDrawn(boxes: readonly OnStand[], place: ViewPlace): readonly DrawingMark[] {
  return boxes.flatMap(({ place: at, size }) => {
    if (size.wideM * place.k < SEEN) return [equipmentBox(place.put(at.at))];
    const ring = ringOn(place, groundOfBox(at, size));
    const [, , right, left] = ring;
    return [
      shapesDrawn({ ink: 'ink', fill: 'paper', wide: 0.4 }, [ring]),
      ...(right && left ? [linesDrawn('ink', 1, [[right, left]])] : []),
    ];
  });
}

const CARD = { w: SIDE_W - 6, h: 60, box: 24, legs: 16 } as const;
const CARDS_MAX = 3;

/** The front of each kind of stand: not to scale, so each size is written. */
function standsDrawn(
  boxes: readonly OnStand[],
  { x, y }: Pick<Room, 'x' | 'y'>,
  { electric, length }: DrawingWords,
): readonly SheetMark[] {
  const { stand } = electric.build.equipment;
  const kinds = new Map<string, OnStand>();
  for (const box of boxes) {
    const key = `${box.size.wideM} ${box.size.highM}`;
    if (!kinds.has(key)) kinds.set(key, box);
  }
  const card = ({ size, says }: OnStand, top: number): readonly SheetMark[] => {
    const scale = CARD.box / Math.max(size.wideM, size.highM);
    const [w, h] = [size.wideM * scale, size.highM * scale];
    const floor = top + 8 + CARD.box + CARD.legs;
    const box: Room = { x: x + 26 - w / 2, y: floor - CARD.legs - h, w, h };
    const legs = [box.x + 2, box.x + w - 2].map((at): Spot[] => [
      [at, box.y + h],
      [at, floor],
    ]);
    const side = box.x + w + 6;
    const high = (from: number, to: number, metres: number): Length => ({
      ...{ from: [side, from], to: [side, to], says: length(metres) },
    });
    const wide = box.y - 3;
    return [
      ...marksOf('equipment', [
        linesDrawn('ink', 0.6, legs),
        boxDrawn({ ink: 'ink', fill: 'paper', wide: 0.45 }, box),
        linesDrawn('ink', 0.7, [
          [
            [x, floor],
            [x + CARD.w, floor],
          ],
        ]),
      ]),
      ...marksOf('name', [
        wordsAmid(says, [box.x + w / 2, box.y + h / 2], sizeWithin(says, 3.2, w - 1), {
          bold: true,
        }),
      ]),
      ...marksOf('size', [
        leadersDrawn(
          [box.y, box.y + h].map((at) => [
            [box.x + w, at],
            [side, at],
          ]),
        ),
        ...(chainDrawn([high(floor, box.y + h, STAND_M), high(box.y + h, box.y, size.highM)]) ??
          []),
        ...(lengthWays({
          ...{ from: [box.x, wide], to: [box.x + w, wide] },
          says: length(size.wideM),
        })[0] ?? []),
      ]),
    ];
  };
  const more = kinds.size - CARDS_MAX;
  return [
    ...headingDrawn(stand.title, more > 0 ? stand.more(more) : stand.under, { x, y, w: CARD.w }),
    ...[...kinds.values()].slice(0, CARDS_MAX).flatMap((box, i) => card(box, y + 16 + i * CARD.h)),
  ];
}

/** Where each stands: to its middle, from the mark on the plan. */
function whereGrid(
  boxes: readonly OnStand[],
  place: ViewPlace,
  from: Extent,
  { electric, layout }: DrawingWords,
): Grid {
  const { title, heads, looks } = electric.build.equipment.where;
  return {
    title,
    columns: [
      { head: heads.box, share: 1.9, side: 'start', bold: true },
      { head: heads.right, share: 0.9, side: 'end' },
      { head: heads.up, share: 0.9, side: 'end' },
      { head: heads.looks, share: 0.9, side: 'end' },
    ],
    rows: boxes.map(({ says, place: { at, faceDeg } }) => {
      const { right, up } = place.across(at);
      return [
        says,
        layout.over(right - from.right[0]),
        layout.over(up - from.up[0]),
        looks(faceDeg),
      ];
    }),
  };
}

export function standsLegend(
  { document }: Pick<PlanAsk, 'document'>,
  { legend, layout, place }: DrawingWords,
): Block {
  const roofs = document.roofs.map((_, i) => i);
  const amid = ({ x, y, w, h }: Room): Spot => [x + w / 2, y + h / 2];
  return legendBlock(legend, [
    { says: place.equipment, drawn: (room) => [equipmentBox(amid(room))] },
    { says: layout.mark, drawn: (room) => startMark(amid(room)) },
    ...(guardsOn(document, roofs).many > 0 ? [guardRow(layout.guard)] : []),
  ]);
}

/** The sheet of the boxes on stands, and the list of their places. */
export function standsSheet(
  { plan, upDeg }: { readonly plan: PlanAsk; readonly upDeg: number },
  boxes: readonly OnStand[],
  words: DrawingWords,
): { readonly sheet: DrawingSheet; readonly where: Grid } {
  const { document } = plan;
  const roofs = document.roofs.map((_, i) => i);
  const across = acrossOf(upDeg);
  const spots = boxes.map(({ place }) => across(place.at));
  const extent = roofs.length === 0 ? extentOf(spots) : planExtent(document, roofs, upDeg);
  const all = extentOf([...document.roofs.flatMap(({ corners }) => corners.map(across)), ...spots]);
  const outline = (at: ViewPlace): Room =>
    roomOf([
      at.spot({ right: extent.right[0], up: extent.up[0] }),
      at.spot({ right: extent.right[1], up: extent.up[1] }),
    ]);
  const placed = (room: Room) => viewIn(all, upDeg, scaleFor(all, room), room);
  const names = namesOf(boxes);
  // The names over the plan and under it take their room from the plan.
  const first = placed(PLAN);
  const many = asidesOf(names, first, outline(first));
  const above = Math.max(0, namesHigh(many.over.length) - 12);
  const beneath = Math.max(0, namesHigh(many.under.length) - UNDER);
  const place = placed({ ...PLAN, y: PLAN.y + above, h: PLAN.h - above - beneath });
  const sides = asidesOf(names, place, outline(place));
  const right = DRAWING_BODY.x + DRAWING_BODY.w;
  const { equipment } = words.electric.build;
  const corner = { right: extent.right[0], up: extent.up[0] };
  return {
    where: whereGrid(boxes, place, extent, words),
    sheet: {
      code: 'E-04',
      page: [
        ...headingDrawn(equipment.standing, equipment.toMiddle, {
          ...{ x: DRAWING_BODY.x + 6, y: DRAWING_BODY.y + 2, w: DRAWING_BODY.w - SIDE_W - 12 },
        }),
        ...marksOf('north', northDrawn(upDeg, [right - 18, DRAWING_BODY.y + 20], words.north)),
        ...marksOf(
          'scale',
          scaleBar(place, [right - 6, DRAWING_BODY.y + DRAWING_BODY.h - 12], words),
        ),
        ...standsDrawn(boxes, { x: right - SIDE_W + 2, y: DRAWING_BODY.y + 38 }, words),
      ],
      views: [
        place.view([
          ...planDrawn(plan, roofs, place),
          ...marksOf('start', startMark(place.spot(corner))),
          ...marksOf('equipment', [
            ...equipmentDrawn(sides, outline(place), right - SIDE_W),
            ...boxesDrawn(boxes, place),
          ]),
        ]),
      ],
    },
  };
}
