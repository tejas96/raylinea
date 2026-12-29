import { clientCards } from './drawing-client-cards';
import {
  arrowDrawn,
  type ClientPicture,
  PICTURE_BOX,
  pictureDrawn,
} from './drawing-client-pictures';
import { type ClientAsk, plantOf } from './drawing-client-plant';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { linesWithin, sizeWithin } from './drawing-letters';
import { solarKwOf, supplyOf } from './drawing-line-facts';
import type { DrawingMark, DrawingSheet, SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, type Room, wordsDrawn } from './drawing-pen';
import type { ClientPlant } from './drawing-safety-words';
import {
  batteriesNamed,
  invertersOf,
  kindsRows,
  panelsNamed,
  powerSaid,
  toldOr,
} from './drawing-system';
import {
  type Block,
  factsBlock,
  type LegendRow,
  legendBlock,
  notesBlock,
  stackOf,
} from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { batteryHoldsKwh } from './wiring-battery';

/** E-01, the customer's own page: where the power goes, in pictures, and how the solar is switched off. */

/** What the power goes through, with its picture and what is said under it. */
interface Station {
  readonly picture: ClientPicture;
  readonly name: string;
  readonly says: readonly string[];
}

const LEFT = DRAWING_BODY.x + 8;
/** From the first box to the end of the last. */
const ROW_W = 294;
const PITCH_MOST = 84;
const TITLE_Y = 24;
const UNDER_Y = 33;
/** The middle of the row; with a battery over it, it stands lower. */
const ROW_Y = { alone: 84, battery: 116 } as const;
const BATTERY_Y = 41;
const BATTERY_H = 36;
const BATTERY_SAYS_W = 60;
const NAME = { size: 5.6, down: 35 } as const;
const SAYS = { size: 4.4, down: 41.6, step: 5.6, most: 3 } as const;
/** From the middle to each of the two arrows, to the grid and back. */
const BESIDE = 4.5;

/** What the inverters say under their picture: their one kind, and what they give. */
function inverterStation(ask: ClientAsk, words: DrawingWords): Station {
  const { client } = words.electric.safety;
  const given = invertersOf(ask.wired);
  const many = given.reduce((sum, each) => sum + each.many, 0);
  const small = ask.wired.wiring.boxes.length === 0;
  const [name, ...names] = [...new Set(given.map((each) => each.name))];
  const kw = solarKwOf(ask.wired);
  return {
    picture: 'inverter',
    name: client.inverters(many, small),
    says: [
      ...(name === undefined || names.length > 0 ? [] : [name]),
      kw === null ? words.noPower : many === 1 ? words.kw(kw) : client.together(kw),
    ],
  };
}

function stationsOf(ask: ClientAsk, plant: ClientPlant, words: DrawingWords): readonly Station[] {
  const { document, wired, parts, yearKwh } = ask;
  const { client } = words.electric.safety;
  const counted = parts.cases.some(({ kind }) => kind === 'solar_meter');
  return [
    {
      picture: 'panels',
      name: client.panels(wired.read.panels),
      says: [
        powerSaid(document, words),
        ...(typeof yearKwh === 'number' ? [client.year(yearKwh)] : []),
      ],
    },
    inverterStation(ask, words),
    ...(counted ? [{ picture: 'meter' as const, name: client.meter, says: [client.counts] }] : []),
    { picture: 'house', name: client.house, says: [client.usesFirst] },
    ...(plant.grid
      ? [
          {
            picture: 'grid' as const,
            name: client.grid,
            says: [client.netMeter(plant.outKw !== 0)],
          },
        ]
      : []),
  ];
}

/** A name and what is said of it, one under the other. */
function saidDrawn(
  { name, says }: Pick<Station, 'name' | 'says'>,
  [x, y]: Spot,
  wide: number,
  from: 'start' | 'middle' | 'end',
): readonly DrawingMark[] {
  const lines = says.flatMap((each) => linesWithin(each, SAYS.size, wide)).slice(0, SAYS.most);
  return [
    wordsDrawn(name, [x, y], sizeWithin(name, NAME.size, wide), { bold: true, from }),
    ...lines.map((line, i) =>
      wordsDrawn(
        line,
        [x, y + SAYS.down - NAME.down + i * SAYS.step],
        sizeWithin(line, SAYS.size, wide),
        { ink: 'soft', from },
      ),
    ),
  ];
}

/** The ways of the power between two boxes: on to the next, or between the house and the grid both ways. */
function wayBetween(from: Room, to: Room, { picture }: Station, plant: ClientPlant) {
  const y = from.y + from.h / 2;
  const [start, end] = [from.x + from.w, to.x];
  if (picture !== 'grid') return arrowDrawn('sun', [start, y], [end, y]);
  if (plant.outKw === 0) return arrowDrawn('act', [end, y], [start, y]);
  return [
    ...arrowDrawn('sun', [start, y - BESIDE], [end, y - BESIDE]),
    ...arrowDrawn('act', [end, y + BESIDE], [start, y + BESIDE]),
  ];
}

/** The battery over what fills it: the inverter, or the house where it has an inverter of its own. */
function batteryDrawn(
  { wired }: ClientAsk,
  stations: readonly Station[],
  boxes: readonly Room[],
  words: DrawingWords,
): readonly SheetMark[] {
  const { batteries = [] } = wired.wiring;
  const { client } = words.electric.safety;
  const over = batteries.every(({ joins }) => joins === 'ac') ? 'house' : 'inverter';
  const under = boxes[stations.findIndex(({ picture }) => picture === over)];
  if (batteries.length === 0 || under === undefined) return [];
  const box: Room = { x: under.x, y: BATTERY_Y, w: under.w, h: BATTERY_H };
  const middle = box.x + box.w / 2;
  const holds = batteries.map(batteryHoldsKwh);
  const kwh = holds.reduce((sum: number, each) => sum + (each ?? 0), 0);
  const units = batteries.reduce((sum, { count }) => sum + count, 0);
  const said = {
    name: client.batteries(units),
    says: [holds.includes(null) ? client.noSize : client.holds(kwh), client.keeps],
  };
  const [right, middleY] = [box.x + box.w + 5, box.y + 13];
  // Over the last box of the row its words stand at the left.
  const beside =
    right + BATTERY_SAYS_W > LEFT + ROW_W
      ? saidDrawn(said, [box.x - 5, middleY], BATTERY_SAYS_W, 'end')
      : saidDrawn(said, [right, middleY], BATTERY_SAYS_W, 'start');
  return [
    ...marksOf('symbol', pictureDrawn('battery', box)),
    ...marksOf('cable', arrowDrawn('sun', [middle, under.y], [middle, box.y + box.h], true)),
    ...marksOf('name', beside),
  ];
}

/** The way of the power across the sheet. */
function rowDrawn(
  ask: ClientAsk,
  plant: ClientPlant,
  y: number,
  words: DrawingWords,
): readonly SheetMark[] {
  const stations = stationsOf(ask, plant, words);
  const { w, h } = PICTURE_BOX;
  const steps = stations.length - 1;
  const pitch = Math.min(PITCH_MOST, (ROW_W - w) / steps);
  const left = LEFT + (ROW_W - w - pitch * steps) / 2;
  const boxes = stations.map((_, i): Room => ({ x: left + i * pitch, y: y - h / 2, w, h }));
  const wide = Math.min(pitch - 3, w + 14);
  return stations.flatMap((station, i) => {
    const [box, next] = [boxes[i] as Room, boxes[i + 1]];
    const follows = stations[i + 1];
    return [
      ...marksOf('symbol', pictureDrawn(station.picture, box)),
      ...marksOf(
        'cable',
        next === undefined || follows === undefined ? [] : wayBetween(box, next, follows, plant),
      ),
      ...marksOf('name', saidDrawn(station, [box.x + w / 2, y + NAME.down], wide, 'middle')),
      ...(i === 0 ? batteryDrawn(ask, stations, boxes, words) : []),
    ];
  });
}

/** What the plant is, what the colours mean, and where the rest stands. */
function columnOf(ask: ClientAsk, plant: ClientPlant, words: DrawingWords): readonly Block[] {
  const { document, wired, site, yearKwh } = ask;
  const { cover, electric } = words;
  const { client } = electric.safety;
  const { facts } = cover;
  const row = (says: string, ink: 'sun' | 'act'): LegendRow => ({
    says,
    drawn: ({ x, y, w, h }) => [
      linesDrawn(ink, 1, [
        [
          [x, y + h / 2],
          [x + w, y + h / 2],
        ],
      ]),
    ],
  });
  return [
    factsBlock(client.system, [
      [facts.power, powerSaid(document, words)],
      [facts.year, toldOr(yearKwh, words, cover.year)],
      ...kindsRows(facts.panels, panelsNamed(document, cover), cover),
      ...kindsRows(facts.inverter, invertersOf(wired), cover),
      ...kindsRows(facts.battery, batteriesNamed(wired), cover),
      [
        electric.facts.names.supply,
        plant.grid ? electric.facts.supply(supplyOf(ask)) : electric.facts.noGrid,
      ],
      ...(plant.grid && site.utilityOperator !== null
        ? [[facts.discom, site.utilityOperator] as const]
        : []),
    ]),
    legendBlock(client.lines.title, [
      row(client.lines.solar, 'sun'),
      ...(plant.grid ? [row(client.lines.grid, 'act')] : []),
    ]),
    notesBlock(
      words.notes,
      [client.notes.full, ...(typeof yearKwh === 'number' ? [client.notes.estimate] : [])],
      DRAWING_COLUMN.w,
    ),
  ];
}

export function clientDrawing(ask: ClientAsk, words: DrawingWords): readonly DrawingSheet[] {
  const { client } = words.electric.safety;
  const plant = plantOf(ask);
  const y = plant.battery ? ROW_Y.battery : ROW_Y.alone;
  const under = client.under(plant);
  return [
    {
      code: 'E-01',
      page: [
        ...marksOf('title', [
          wordsDrawn(client.title, [LEFT - 2, TITLE_Y], 11, { serif: true }),
          wordsDrawn(under, [LEFT - 2, UNDER_Y], sizeWithin(under, 4.8, ROW_W), { ink: 'soft' }),
        ]),
        ...rowDrawn(ask, plant, y, words),
        ...clientCards(ask, plant, { x: LEFT, y: y + 68, w: ROW_W }, words),
        ...stackOf(columnOf(ask, plant, words), DRAWING_COLUMN),
      ],
      views: [],
    },
  ];
}
