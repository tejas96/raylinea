import type { MarketStandard } from '../format/drawing-facts';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { heightKnown, roofHeights } from './drawing-heights';
import { numbersIn } from './drawing-layout-lists';
import { sizeWithin } from './drawing-letters';
import type { DrawingSheet, DrawnPicture } from './drawing-marks';
import { marksOf, wordsDrawn } from './drawing-pen';
import type { PlanAsk } from './drawing-plan';
import type { ConnectionNumbers } from './drawing-readers';
import { standardsOf } from './drawing-standards';
import {
  batteriesNamed,
  invertersOf,
  kindsRows,
  panelsNamed,
  powerSaid,
  toldOr,
} from './drawing-system';
import { type Block, type Fact, factsBlock, gridBlock, stackOf } from './drawing-tables';
import { coverPictureIn } from './drawing-views';
import type { DrawingWords, LegsMade } from './drawing-words';
import { roofKindOf } from './roof-kind';
import type { StudioSite } from './site';
import type { DesignMount, DrawingCode } from './vocabulary';
import type { FactTold } from './weather-shown';
import { boxStringsOf } from './wiring-lines';
import type { WiredAsk } from './wiring-parts';

/** G-01: what the plant is and looks like, where it stands, whose it is, its drawings and the standards behind them. */

/** The weather and the land of the place, by the market's codes. */
export interface CoverPlace {
  /** The least and the highest wind the code names for the district, in metres a second. */
  readonly wind: FactTold<{ readonly low: number; readonly high: number }>;
  readonly quake: FactTold<readonly string[]>;
  /** The class of the land round the house, by the code's own name; `null`: nobody said it. */
  readonly land: string | null;
  readonly air: FactTold<{ readonly lowC: number; readonly highC: number }>;
  readonly bySea: FactTold<boolean>;
}

export interface CoverAsk extends PlanAsk {
  readonly mount: DesignMount;
  readonly site: StudioSite;
  /** What the project is called. */
  readonly project: string | null;
  readonly wired: WiredAsk | null;
  /** `null`: the steel is not made. */
  readonly legs: LegsMade | null;
  /** The year of the design as its screens say it. */
  readonly yearKwh: FactTold<number>;
  readonly place: CoverPlace;
  /** `null`: nobody is named; for the installer, its company is not read. */
  readonly people: Readonly<Record<'customer' | 'designer' | 'installer', string | null>>;
  readonly standards: readonly MarketStandard[];
}

/** The panels and the inverters that a design has; with no wiring yet it says so. */
export function systemRows(
  { document, wired }: Pick<CoverAsk, 'document' | 'wired'>,
  words: DrawingWords,
): readonly Fact[] {
  const { cover, kw, count } = words;
  const { facts } = cover;
  const inverters = wired === null ? [] : invertersOf(wired);
  const gives = inverters.reduce<number | null>(
    (sum, { kw: each, many }) => (sum === null || each === null ? null : sum + each * many),
    0,
  );
  return [
    ...kindsRows(facts.panels, panelsNamed(document, cover), cover),
    [facts.power, powerSaid(document, words)],
    ...(inverters.length === 0
      ? [[facts.inverter, cover.notMade] as const]
      : [
          ...kindsRows(facts.inverter, inverters, cover),
          [facts.inverterPower, gives === null ? words.unknown : kw(gives)] as const,
          ...(wired?.read.boxes.length
            ? [[facts.strings, count(boxStringsOf(wired.wiring))] as const]
            : []),
        ]),
    ...kindsRows(facts.battery, batteriesNamed(wired), cover),
  ];
}

/** The same with what the steps after them made; a step not done says so. */
function systemFacts(ask: CoverAsk, words: DrawingWords): readonly Fact[] {
  const { cover, layout } = words;
  return [
    ...systemRows(ask, words),
    [cover.facts.year, toldOr(ask.yearKwh, words, cover.year)],
    [cover.facts.tables, layout.legs(numbersIn(ask.tables), ask.legs)],
  ];
}

/** The wind, the land and the earthquakes of the place, by the market's codes. */
export function placeRows(
  { place }: Pick<CoverAsk, 'place'>,
  words: DrawingWords,
): readonly Fact[] {
  const { cover, unknown } = words;
  const { facts } = cover;
  return [
    [facts.wind, toldOr(place.wind, words, ({ low, high }) => cover.wind(low, high))],
    [facts.land, place.land ?? unknown],
    [facts.quake, toldOr(place.quake, words, (zones) => zones.join(', '))],
  ];
}

/** Who joins the site to the grid, and up to which load. */
export const joinedRows = ({ site }: Pick<CoverAsk, 'site'>, { cover, kw }: DrawingWords) =>
  ({
    discom: [cover.facts.discom, site.utilityOperator || null],
    load: [cover.facts.load, site.sanctionedLoadKw === null ? null : kw(site.sanctionedLoadKw)],
  }) as const;

/** What a power company looks for first: what is not known of it says so. */
function companyFacts(
  ask: Pick<CoverAsk, 'site'>,
  { consumer, application }: ConnectionNumbers,
  words: DrawingWords,
): readonly Fact[] {
  const { facts } = words.cover;
  const { discom, load } = joinedRows(ask, words);
  const rows = [
    discom,
    [facts.consumer, consumer],
    load,
    [facts.application, application],
  ] as const;
  return rows.map(([name, value]) => [name, value ?? words.unknown]);
}

/** The highest roof over the ground; `null`: the design has none. */
export function highestRoof({ document, scene }: Pick<PlanAsk, 'document' | 'scene'>) {
  const tops = document.roofs.map((roof, i) =>
    roofKindOf(roof) === 'hole' ? 0 : (roofHeights(scene, i)?.topM ?? 0),
  );
  const topM = Math.max(0, ...tops);
  return topM === 0 ? null : { topM, known: heightKnown(document, tops.indexOf(topM)) };
}

/**
 * What the engineer needs of the place says when it is not known; the rest is then left out. `apart`: who joins it to
 * the grid has a table of its own.
 */
function siteRows(ask: CoverAsk, apart: boolean, words: DrawingWords): readonly Fact[] {
  const { site, place } = ask;
  const { cover } = words;
  const { facts } = cover;
  const joined = joinedRows(ask, words);
  const highest = highestRoof(ask);
  const known = (name: string, value: string | null): readonly Fact[] =>
    value === null || value === '' ? [] : [[name, value]];
  return [
    ...known(facts.address, site.address),
    ...known(facts.pin, site.pin && cover.pin(site.pin.latitude, site.pin.longitude)),
    ...(apart ? [] : [...known(...joined.discom), ...known(...joined.load)]),
    ...placeRows(ask, words),
    // Near the sea the list of the codes says it; where nobody knows, that list may lack one.
    ...(typeof place.bySea === 'boolean'
      ? []
      : [[facts.sea, toldOr(place.bySea, words, () => '')] as const]),
    ...(place.air === null
      ? []
      : [
          [
            facts.air,
            toldOr(place.air, words, ({ lowC, highC }) => cover.air(lowC, highC)),
          ] as const,
        ]),
    ...known(
      facts.height,
      highest && words.place.over({ lowM: highest.topM, topM: highest.topM }, highest.known),
    ),
  ];
}

/** How a sheet of the set is called, and how many it is on. */
export interface SheetListed {
  readonly code: DrawingCode;
  readonly title: string;
  readonly many: number;
}

const TITLE = 15;
const UNDER_TITLE = 5.4;
const LEFT = DRAWING_BODY.x + 12;
const WIDE = DRAWING_BODY.w - 24;
const TITLE_Y = DRAWING_BODY.y + 34;
const LISTS_Y = TITLE_Y + 26;
const BETWEEN = 12;
const LIST_W = (WIDE - BETWEEN) / 2;
const RIGHT = LEFT + LIST_W + BETWEEN;
/** Over the picture, and under it to the end of the room. */
const PICTURE_APART = 8;

/** The picture under the two lists: under both of them, or beside the longer one where it is larger there. */
function pictureUnder([left, right]: readonly [Block, Block]): DrawnPicture | null {
  const room = (x: number, w: number, under: number) => {
    const y = LISTS_Y + under + PICTURE_APART;
    return { x, y, w, h: DRAWING_BODY.y + DRAWING_BODY.h - PICTURE_APART - y };
  };
  return coverPictureIn([
    room(LEFT, WIDE, Math.max(left.h, right.h)),
    room(LEFT, LIST_W, left.h),
    room(RIGHT, LIST_W, right.h),
  ]);
}

/** `pictured`: there is a picture of the plant to stand under the lists; `connection`: the set is for a power company. */
export function coverDrawing(
  ask: CoverAsk,
  {
    others,
    own,
    pictured,
    connection,
  }: {
    readonly others: readonly SheetListed[];
    /** On how many sheets the cover is, with those after it. */
    readonly own: number;
    readonly pictured: boolean;
    readonly connection: ConnectionNumbers | null;
  },
  words: DrawingWords,
): DrawingSheet {
  const { cover } = words;
  const { wired, site, people } = ask;
  const headline = cover.headline(powerSaid(ask.document, words), ask.mount);
  const under = cover.under({
    ...{ project: ask.project, site: site.name },
    grid:
      wired === null
        ? null
        : wired.wiring.grid === 'none'
          ? 'none'
          : (site.supplyPhase ?? 'joined'),
  });
  const named = standardsOf(ask.standards, {
    ...{ document: ask.document, wired, steel: ask.legs !== null, bySea: ask.place.bySea === true },
  });
  const listed = [{ code: 'G-01', title: words.title('G-01'), many: own } as const, ...others];
  const lists = [
    gridBlock({
      title: cover.list,
      columns: [
        { head: cover.number, share: 0.5, side: 'start', bold: true },
        { head: cover.drawing, share: 1.8, side: 'start' },
        { head: cover.sheets, share: 0.5, side: 'end' },
      ],
      rows: listed.map(({ code, title, many }) => [code, title, words.count(many)]),
    }),
    gridBlock({
      title: cover.standards,
      columns: [
        { head: cover.ofWhat, share: 0.7, side: 'start' },
        { head: cover.standard, share: 1.8, side: 'start', bold: true },
      ],
      // Each plant falls under a safety law, so an empty list is one the market does not have.
      rows:
        named.length === 0
          ? [[cover.noStandards, words.none]]
          : named.map(({ about, names }) => [cover.about[about], names.join(' · ')]),
    }),
  ] as const;
  const picture = pictured && ask.tables.length > 0 ? pictureUnder(lists) : null;
  const persons = (['customer', 'designer', 'installer'] as const).flatMap((who): Fact[] => {
    const name = people[who] ?? (who === 'installer' ? words.none : null);
    return name === null ? [] : [[cover.facts[who], name]];
  });
  return {
    code: 'G-01',
    page: [
      ...marksOf('title', [
        wordsDrawn(headline, [LEFT, TITLE_Y], sizeWithin(headline, TITLE, WIDE, { serif: true }), {
          serif: true,
        }),
        ...(under === ''
          ? []
          : [
              wordsDrawn(under, [LEFT, TITLE_Y + 11], sizeWithin(under, UNDER_TITLE, WIDE), {
                ink: 'soft',
              }),
            ]),
      ]),
      ...lists.flatMap((list, i) => list.at({ x: i === 0 ? LEFT : RIGHT, y: LISTS_Y, w: LIST_W })),
      ...stackOf(
        [
          factsBlock(cover.system, systemFacts(ask, words)),
          ...(connection === null
            ? []
            : [factsBlock(cover.company, companyFacts(ask, connection, words))]),
          factsBlock(cover.site, siteRows(ask, connection !== null, words)),
          factsBlock(cover.people, persons),
        ],
        DRAWING_COLUMN,
      ),
    ],
    views: [],
    ...(picture !== null && { pictures: [picture] }),
  };
}
