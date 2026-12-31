import type { EarthPart } from './cables';
import { type BoxStands, type BuildAsk, boxesSaid } from './drawing-boxes';
import type { PitFor } from './drawing-build-words';
import type { CableMarked } from './drawing-electric';
import { DRAWING_COLUMN } from './drawing-frame';
import { rodsSaid } from './drawing-lightning-seen';
import type { DrawingMark } from './drawing-marks';
import { boxDrawn, linesDrawn, type Room, roundDrawn } from './drawing-pen';
import { laSign, pitSign } from './drawing-pit';
import { guardRow } from './drawing-plan';
import {
  type Block,
  type Fact,
  factsBlock,
  type Grid,
  type GridCell,
  type LegendRow,
  legendBlock,
  notesBlock,
} from './drawing-tables';
import { type Across, startMark, type ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { ROD_KEEPS_M } from './panel-rods';
import { rodsOf } from './panels-safety';
import type { Earthed } from './wiring-shapes';

/** What stands beside an earthing plan: which wire goes to which pit, how long each is, and what the marks are. */

export type EarthListsAsk = Pick<BuildAsk, 'wired' | 'places' | 'cables'>;

/** What the wires of a row earth; `null` for another cable. */
const partOf = ({ goes }: CableMarked): EarthPart | null =>
  goes.from === 'earth' ? goes.part : null;

const endsAt = ({ goes }: CableMarked, part: EarthPart, of: Earthed): boolean =>
  goes.from === 'earth' && goes.part === part && goes.to.includes(of);

/** What ends at each pit, with the size of each of its cables. */
function takenBy(pits: readonly { readonly of: Earthed }[], cables: readonly CableMarked[]) {
  const framed = pits.filter(({ of }) => cables.some((each) => endsAt(each, 'frames', of)));
  // The frames have two ways down: the first one goes to the pit that is dug for them.
  const first = framed.find(({ of }) => of === 'panels') ?? framed[0];
  const apart = pits.some(({ of }) => of === 'inverter');
  return pits.map((pit) => {
    const boxes: PitFor = pit.of === 'panels' && apart ? 'combiners' : 'inverter';
    const says: readonly (readonly [EarthPart, PitFor])[] = [
      ['boxes', boxes],
      ['frames', pit === first ? 'panels' : 'second'],
      ['lightning', 'lightning'],
    ];
    return says.flatMap(([part, takes]) => {
      const mine = cables.filter((each) => endsAt(each, part, pit.of));
      return mine.length === 0 ? [] : [{ takes, made: mine.map(({ made }) => made) }];
    });
  });
}

/** Everything that finds no way to a pit, by its name. */
export function earthLostSaid(
  { plan, wired }: Pick<BuildAsk, 'plan' | 'wired'>,
  boxes: readonly BoxStands[],
  words: DrawingWords,
): readonly string[] {
  const { lost } = wired.cables.earth;
  const cases = new Set(lost.flatMap((each) => (each.of === 'case' ? [each.key] : [])));
  const ids = new Set(lost.flatMap((each) => (each.of === 'rod' ? [each.id] : [])));
  const frames = lost.filter(({ of }) => of === 'frame').length;
  const rods = rodsOf(plan.document).filter(({ id }) => ids.has(id));
  return [
    ...boxesSaid(boxes.filter(({ key }) => key !== 'net_meter' && cases.has(key))),
    ...(frames === 0 ? [] : [words.electric.build.earth.pits.frames(frames)]),
    ...(rods.length === 0 ? [] : [rodsSaid(rods, words)]),
  ];
}

/** Which pit is for what, with the size of each wire that ends there. */
export function pitsGrid(
  { wired, cables }: EarthListsAsk,
  lost: readonly string[],
  { electric }: DrawingWords,
): Grid {
  const { pits: words } = electric.build.earth;
  return {
    title: words.title,
    columns: [
      { head: words.heads.pit, share: 0.35, side: 'start', bold: true },
      { head: words.heads.for, share: 1.9, side: 'start' },
      { head: words.heads.cable, share: 1.25, side: 'start' },
    ],
    rows: [
      ...takenBy(wired.cables.earth.pits, cables).flatMap((mine, i): GridCell[][] => {
        const rows = mine.flatMap(({ takes, made }) =>
          [...new Set(made.map(electric.cable.size))].map((size, nth) => [
            nth === 0 ? words.takes(takes) : '',
            size,
          ]),
        );
        if (rows.length === 0) return [[`${i + 1}`, { warns: words.none }, '']];
        return rows.map((cells, nth) => [nth === 0 ? `${i + 1}` : '', ...cells]);
      }),
      ...lost.map((says) => ['', { warns: says }, { warns: words.lost }]),
    ],
  };
}

/** Where each pit is dug, from the mark on the plan. */
export function pitPlaces(
  { wired, places }: EarthListsAsk,
  place: ViewPlace,
  from: Across,
  { electric, layout }: DrawingWords,
): Grid {
  const { where } = electric.build.earth;
  return {
    title: where.title,
    columns: [
      { head: where.heads.pit, share: 1, side: 'start', bold: true },
      { head: where.heads.right, share: 1, side: 'end' },
      { head: where.heads.up, share: 1, side: 'end' },
    ],
    rows: wired.cables.earth.pits.map(({ at }, i) => {
      const { right, up } = place.across(places.placeOf({ ...at, up: 0 }));
      return [`${i + 1}`, layout.over(right - from.right), layout.over(up - from.up)];
    }),
  };
}

/** The pits and what they are made of, then every earth wire with its length. */
export function earthFacts(
  { wired, cables }: EarthListsAsk,
  { electric, count, lengthUnit }: DrawingWords,
): readonly Block[] {
  const { facts: words, cables: named } = electric.build.earth;
  const { pits } = wired.cables.earth;
  const { mostOhm, electrodeMm, electrodeLongM } = wired.facts.earth;
  const apart = pits.flatMap(({ at }, i) =>
    pits
      .slice(i + 1)
      .map((other) => Math.hypot(other.at.east - at.east, other.at.north - at.north)),
  );
  const wires = cables.flatMap((each): Fact[] => {
    const { goes, made, metres, mark } = each;
    if (goes.from !== 'earth' || metres === null) return [];
    return [
      [
        `W${mark}  ${named[goes.part]}`,
        `${electric.cable.size(made)}, ${electric.cable.metres(metres)}`,
      ],
    ];
  });
  return [
    factsBlock(words.title, [
      [words.pits, count(pits.length)],
      ...(apart.length === 0 ? [] : [[words.apart, lengthUnit(Math.min(...apart))] as const]),
      [words.least, lengthUnit(electrodeLongM)],
      [words.target, words.ohms(mostOhm)],
      [words.electrode, words.rod(electrodeMm, lengthUnit(electrodeLongM))],
    ]),
    ...(wires.length === 0 ? [] : [factsBlock(named.title, wires)]),
  ];
}

const EARTH_WIDE = 0.7;
const STEEL_WIDE = 0.3;
const STRIP_WIDE = 0.9;
/** How each way of the earth is drawn. */
export type EarthLook = 'cable' | 'joins' | 'steel' | 'strip' | 'lost';
export const EARTH_LOOKS = {
  cable: { ink: 'earth', wide: EARTH_WIDE, dashed: false },
  joins: { ink: 'earth', wide: EARTH_WIDE, dashed: true },
  steel: { ink: 'earth', wide: STEEL_WIDE, dashed: false },
  strip: { ink: 'sun', wide: STRIP_WIDE, dashed: false },
  lost: { ink: 'warn', wide: EARTH_WIDE, dashed: false },
} as const satisfies Record<EarthLook, unknown>;

export function earthLegend(
  { wired }: Pick<EarthListsAsk, 'wired'>,
  has: Readonly<Record<'rods' | 'guards' | 'steel' | 'start', boolean>>,
  { legend, electric, layout }: DrawingWords,
): Block {
  const words = electric.build.earth.legend;
  const { wires, pits } = wired.cables.earth;
  const frames = has.steel ? wired.cables.earth.frames : [];
  const lies = (part: EarthPart) => wires.some((wire) => wire.part === part);
  const amid = ({ x, y, w, h }: Room) => [x + w / 2, y + h / 2] as const;
  const line = (look: EarthLook): LegendRow => ({
    says: words[look],
    drawn: ({ x, y, w, h }): readonly DrawingMark[] => {
      const { ink, wide, dashed } = EARTH_LOOKS[look];
      return [
        linesDrawn(
          ink,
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
    },
  });
  return legendBlock(legend, [
    ...(lies('frames') || lies('boxes') ? [line('cable')] : []),
    ...(lies('joint') ? [line('joins')] : []),
    ...(frames.some(({ lost }) => !lost) ? [line('steel')] : []),
    ...(frames.some(({ lost }) => lost) ? [line('lost')] : []),
    ...(lies('lightning') ? [line('strip')] : []),
    ...(has.rods ? [{ says: words.la, drawn: (room: Room) => [laSign(amid(room))] }] : []),
    ...(pits.length === 0
      ? []
      : [
          {
            says: words.pit,
            drawn: (room: Room) => pitSign(1, amid(room)),
          },
        ]),
    ...(has.steel && lies('frames')
      ? [
          {
            says: words.joint,
            drawn: (room: Room) => [
              roundDrawn({ ink: 'earth', fill: 'earth', wide: 0 }, amid(room), 1),
            ],
          },
        ]
      : []),
    {
      says: words.box,
      drawn: (room) => [
        boxDrawn(
          { ink: 'ink', fill: 'paper', wide: 0.45 },
          { x: amid(room)[0] - 1.5, y: amid(room)[1] - 1.5, w: 3, h: 3 },
        ),
      ],
    },
    ...(pits.length === 0 || !has.start
      ? []
      : [{ says: layout.mark, drawn: (room: Room) => startMark(amid(room)) }]),
    ...(has.guards ? [guardRow(layout.guard)] : []),
  ]);
}

export function earthNotes({ wired, cables }: EarthListsAsk, words: DrawingWords): Block {
  const { notes } = words.electric.build.earth;
  const { earth } = wired.cables;
  const has = (part: EarthPart) => earth.wires.some((wire) => wire.part === part);
  const frames = cables.find((each) => partOf(each) === 'frames');
  return notesBlock(
    words.notes,
    [
      words.unit,
      ...(earth.pits.length === 0 ? [] : [notes.measure]),
      ...(has('boxes') && !earth.lost.some(({ of }) => of === 'case') ? [notes.twice] : []),
      ...(wired.worked.rod && frames !== undefined
        ? [notes.thick(words.electric.cable.size(frames.made))]
        : []),
      ...(has('lightning') ? [notes.strip(words.lengthUnit(ROD_KEEPS_M))] : []),
      notes.seeCables,
    ],
    DRAWING_COLUMN.w,
  );
}
