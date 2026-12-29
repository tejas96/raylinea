import { asidesOf, equipmentDrawn, equipmentOf, namesHigh } from './drawing-equipment';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import type { DrawingSheet, Spot } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { marksOf, type Room } from './drawing-pen';
import { planDrawn, planExtent, planLong } from './drawing-plan';
import { clearOf, cutTo, lieIn, roomOf, waysOffEdges, wordsPlaced } from './drawing-room';
import { type SiteAsk, siteFacts, siteLegend, siteNotes } from './drawing-site-lists';
import { levelsDrawn, levelTag, nameWays, sizesDrawn } from './drawing-site-marks';
import { factsBlock, pairsGrid, stackHigh, stackOf } from './drawing-tables';
import { type Thing, thingsDrawn, thingsOf } from './drawing-things';
import {
  acrossOf,
  extentOf,
  northDrawn,
  ringOn,
  scaleBar,
  scaleFor,
  type ViewPlace,
  viewIn,
} from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { buildingsOf } from './roof-buildings';

/** The site plan: each building with the levels of its roofs, what stands there, and where the equipment is. */

/** Room for the names of the equipment at both sides, and for the lengths under the plan. */
const PLAN: Room = {
  x: DRAWING_BODY.x + 48,
  y: DRAWING_BODY.y + 14,
  w: DRAWING_BODY.w - 100,
  h: DRAWING_BODY.h - 48,
};
/** What is free under it. */
const UNDER = DRAWING_BODY.h - PLAN.h - 14;

/** A thing with the outline it has on the sheet. */
type Seen = Thing & { readonly spots: readonly Spot[] };

/** The things on the ground that the sheet reaches, a wide one cut where the drawing ends, and those further off. */
function onGroundOf(things: readonly Thing[], place: ViewPlace) {
  const near: Seen[] = [];
  const further: Thing[] = [];
  for (const thing of things) {
    if (thing.on !== null) continue;
    const spots = cutTo(ringOn(place, thing.ring), DRAWING_BODY);
    if (spots.length === 0) further.push(thing);
    else near.push({ ...thing, spots });
  }
  return { near, further };
}

/** The roofs whose things stand in the list of an array layout: those of the buildings with tables. */
function listedOn({ document, tables }: SiteAsk): ReadonlySet<string> {
  const withTables = new Set(tables.map(({ roof }) => roof));
  return new Set(
    buildingsOf(document).flatMap(({ members }) =>
      members.some((roof) => withTables.has(roof))
        ? members.flatMap((i) => document.roofs[i]?.id ?? [])
        : [],
    ),
  );
}

export function siteDrawing(ask: SiteAsk, words: DrawingWords): readonly DrawingSheet[] {
  const { document, upDeg } = ask;
  if (document.roofs.length === 0) return [];
  const roofs = document.roofs.map((_, i) => i);
  const equipment = equipmentOf(document, ask.places, words);
  const extent = planExtent(document, roofs, upDeg);
  const across = acrossOf(upDeg);
  const all = extentOf([
    ...document.roofs.flatMap(({ corners }) => corners.map(across)),
    ...equipment.flatMap(({ at, others }) => [at, ...others].map(across)),
  ]);
  const roofsOn = (at: ViewPlace): Room =>
    roomOf([
      at.spot({ right: extent.right[0], up: extent.up[0] }),
      at.spot({ right: extent.right[1], up: extent.up[1] }),
    ]);
  const placed = (room: Room) => viewIn(all, upDeg, scaleFor(all, room), room);
  // The names over the plan and under it take their room from the plan.
  const first = placed(PLAN);
  const many = asidesOf(equipment, first, roofsOn(first));
  const above = Math.max(0, namesHigh(many.over.length) - (PLAN.y - DRAWING_BODY.y));
  const beneath = Math.max(0, namesHigh(many.under.length) - UNDER);
  const place = placed({ ...PLAN, y: PLAN.y + above, h: PLAN.h - above - beneath });
  const plan = roofsOn(place);
  const sides = asidesOf(equipment, place, plan);

  const things = thingsOf(document, words);
  const { near, further } = onGroundOf(things, place);
  const room = wordsPlaced();
  const boxes = equipmentDrawn(sides, plan);
  room.keep(boxes);
  const sizes = sizesDrawn(planLong(document, roofs, upDeg), plan, sides, words.length, room);
  const levels = levelsDrawn(ask, things, place, room, words);
  const panels = ask.tables.map(({ ring }) => roomOf(ringOn(place, ring)));
  const listed = listedOn(ask);
  const onRoofs = things.flatMap((thing): Seen[] =>
    thing.on === null ? [] : [{ ...thing, spots: ringOn(place, thing.ring) }],
  );
  const shown = [...onRoofs, ...near].map(({ says, on, spots }) => ({
    ...{ says, inList: on !== null && listed.has(on), stands: roomOf(spots) },
  }));
  const outlines = document.roofs.map(({ corners }) => ringOn(place, corners));
  const unnamed: string[] = [];
  const named = shown.flatMap(({ says, inList, stands }) => {
    const others = shown.flatMap((other) => (other.stands === stands ? [] : [other.stands]));
    const free = waysOffEdges(outlines, nameWays(says, stands)).find(
      (way) => lieIn(DRAWING_BODY, way) && clearOf([...panels, ...others], way) && room.take(way),
    );
    // The layout has a name with no free place in its list, with a letter.
    if (free === undefined && !inList) unnamed.push(says);
    return free ?? [];
  });
  const facts = siteFacts(ask, words);
  const { site, level } = words.place;
  const blocks = [
    siteLegend(ask, equipment.length > 0, words),
    siteNotes(ask, { further, unnamed }, words),
  ];
  const list = factsBlock(site, facts);
  const listHere = stackHigh([list, ...blocks]) <= DRAWING_COLUMN.h;
  const edge = DRAWING_BODY.x + DRAWING_BODY.w;
  const north: Spot = [edge - 18, DRAWING_BODY.y + 20];
  const bar: Spot = [edge - 6, DRAWING_BODY.y + DRAWING_BODY.h - 12];
  const ground: Spot = [plan.x + 8, plan.y + plan.h + 17];
  return [
    {
      code: 'G-02',
      page: [
        ...marksOf('north', northDrawn(upDeg, north, words.north)),
        ...marksOf('scale', scaleBar(place, bar, words)),
        ...stackOf([...(listHere ? [list] : []), ...blocks], DRAWING_COLUMN),
      ],
      views: [
        place.view([
          ...thingsDrawn(near.map(({ spots }) => spots)),
          ...planDrawn(ask, roofs, place),
          ...marksOf('equipment', boxes),
          ...marksOf('size', sizes),
          ...marksOf('name', named),
          ...marksOf('level', [...levels, ...levelTag(level(0), ground)]),
        ]),
      ],
    },
    ...furtherSheets('G-02', listHere ? [] : [pairsGrid(site, facts)]),
  ];
}
