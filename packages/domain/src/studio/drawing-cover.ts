import type { MarketStandard } from '../format/drawing-facts';
import type { WiredAsk } from './bom-dc';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { heightKnown, roofHeights } from './drawing-heights';
import { numbersIn } from './drawing-layout-lists';
import { sizeWithin } from './drawing-letters';
import type { DrawingCode, DrawingSheet, SheetMark } from './drawing-marks';
import { marksOf, wordsDrawn } from './drawing-pen';
import type { PlanAsk } from './drawing-plan';
import { standardsOf } from './drawing-standards';
import { type Fact, factsBlock, gridBlock, stackOf } from './drawing-tables';
import type { CoverWords, DrawingWords, LegsMade } from './drawing-words';
import { panelsIn } from './panel-rows';
import { kwOfPanels } from './panel-size';
import { roofKindOf } from './roof-kind';
import type { StudioSite } from './site';
import type { DesignMount } from './vocabulary';
import { isSmall, linesOf, unitsOf } from './wiring-lines';

/** G-01: what the plant is, where it stands, whose it is, its drawings and the standards behind them. */

/** What a cover is told of the place: `null`: read, and nobody knows it; `unread`: not read yet, or it failed. */
type Told<Value> = Value | null | 'unread';

/** The weather and the land of the place, by the market's codes. */
export interface CoverPlace {
  /** The least and the highest wind the code names for the district, in metres a second. */
  readonly wind: Told<{ readonly low: number; readonly high: number }>;
  readonly quake: Told<readonly string[]>;
  /** The class of the land round the house, by the code's own name; `null`: nobody said it. */
  readonly land: string | null;
  readonly air: Told<{ readonly lowC: number; readonly highC: number }>;
  readonly bySea: Told<boolean>;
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
  readonly yearKwh: Told<number>;
  readonly place: CoverPlace;
  /** `null`: nobody is named; for the installer, its company is not read. */
  readonly people: Readonly<Record<'customer' | 'designer' | 'installer', string | null>>;
  readonly standards: readonly MarketStandard[];
}

/** What a row says of a thing told, or that nobody knows it, or that it is not read. */
const toldOr = <Value>(
  told: Told<Value>,
  { unknown, none }: Pick<DrawingWords, 'unknown' | 'none'>,
  say: (value: Value) => string,
): string => {
  if (told === null) return unknown;
  return told === 'unread' ? none : say(told as Value);
};

/** Past this many kinds of one thing, the rest stand in one row. */
const KINDS_MAX = 4;

interface Kind {
  readonly name: string;
  many: number;
}

/** So many of each kind, the most first. */
function kindsRows(
  name: string,
  given: readonly { readonly name: string; readonly many: number }[],
  { of, more }: CoverWords,
): readonly Fact[] {
  const kinds: Kind[] = [];
  for (const { name: called, many } of given) {
    const same = kinds.find((kind) => kind.name === called);
    if (same === undefined) kinds.push({ name: called, many });
    else same.many += many;
  }
  const sorted = kinds.filter(({ many }) => many > 0).sort((a, b) => b.many - a.many);
  const shown = sorted.length > KINDS_MAX ? sorted.slice(0, KINDS_MAX - 1) : sorted;
  const rest = sorted.slice(shown.length);
  return [
    ...shown.map((kind, i): Fact => [i === 0 ? name : '', of(kind.many, kind.name)]),
    ...(rest.length === 0
      ? []
      : [
          [
            '',
            more(
              rest.length,
              rest.reduce((sum, { many }) => sum + many, 0),
            ),
          ] as const,
        ]),
  ];
}

/** The inverters of a wiring, small ones too, each with what it gives. */
function invertersOf({ wiring }: WiredAsk) {
  const model = (id: string) => wiring.models.find((one) => one.id === id);
  const given = [
    ...wiring.boxes.map((box) => ({ own: model(box.model), units: () => 1 })),
    ...linesOf(wiring).map(({ string, to }) => {
      const own = model(to.line);
      const units = () =>
        own !== undefined && isSmall(own.spec) ? unitsOf(own.spec, string.runs) : 0;
      return { own, units };
    }),
  ];
  return given.flatMap(({ own, units }) => {
    if (own === undefined) return [];
    const { spec, brand, model: named } = own;
    const each = isSmall(spec) ? (spec.ratedAcW ?? null) : (spec.acKw ?? null);
    const kw = each === null ? null : isSmall(spec) ? kwOfPanels(1, each) : each;
    return [{ name: `${brand} ${named}`, many: units(), kw }];
  });
}

/** The panels, and what the steps after them made of them; a step not done says so. */
function systemFacts(ask: CoverAsk, words: DrawingWords): readonly Fact[] {
  const { document, wired } = ask;
  const { cover, kw, count } = words;
  const { facts } = cover;
  const { rows = [], kinds = [] } = document.panels ?? {};
  const panels = rows.flatMap((row) => {
    const kind = kinds.find(({ id }) => id === row.kind);
    return kind === undefined ? [] : [{ kind, many: panelsIn(row) }];
  });
  const inverters = wired === null ? [] : invertersOf(wired);
  const gives = inverters.reduce<number | null>(
    (sum, { kw: each, many }) => (sum === null || each === null ? null : sum + each * many),
    0,
  );
  const batteries = (wired?.wiring.batteries ?? []).map(({ brand, model, count: many }) => ({
    ...{ name: `${brand} ${model}`, many },
  }));
  return [
    ...kindsRows(
      facts.panels,
      panels.map(({ kind, many }) => ({
        name: cover.panel(`${kind.brand} ${kind.model}`, kind.spec.watt),
        many,
      })),
      cover,
    ),
    [facts.power, words.kwp(powerOf(ask))],
    ...(inverters.length === 0
      ? [[facts.inverter, cover.notMade] as const]
      : [
          ...kindsRows(facts.inverter, inverters, cover),
          [facts.inverterPower, gives === null ? words.unknown : kw(gives)] as const,
          [facts.strings, count(wired?.wiring.strings.length ?? 0)] as const,
        ]),
    ...kindsRows(facts.battery, batteries, cover),
    [facts.year, toldOr(ask.yearKwh, words, cover.year)],
    [facts.tables, words.layout.legs(numbersIn(ask.tables), ask.legs)],
  ];
}

const powerOf = ({ document: { panels } }: Pick<CoverAsk, 'document'>): number =>
  (panels?.rows ?? []).reduce((sum, row) => {
    const watt = panels?.kinds.find(({ id }) => id === row.kind)?.spec.watt ?? 0;
    return sum + kwOfPanels(panelsIn(row), watt);
  }, 0);

/** What the engineer needs of the place says when it is not known; the rest is then left out. */
function siteRows(ask: CoverAsk, words: DrawingWords): readonly Fact[] {
  const { document, site, place, scene } = ask;
  const { cover, unknown, kw } = words;
  const { facts } = cover;
  const tops = document.roofs.map((roof, i) =>
    roofKindOf(roof) === 'hole' ? 0 : (roofHeights(scene, i)?.topM ?? 0),
  );
  const topM = Math.max(0, ...tops);
  const known = (name: string, value: string | null): readonly Fact[] =>
    value === null || value === '' ? [] : [[name, value]];
  return [
    ...known(facts.address, site.address),
    ...known(facts.pin, site.pin && cover.pin(site.pin.latitude, site.pin.longitude)),
    ...known(facts.discom, site.utilityOperator),
    ...known(facts.load, site.sanctionedLoadKw === null ? null : kw(site.sanctionedLoadKw)),
    [facts.wind, toldOr(place.wind, words, ({ low, high }) => cover.wind(low, high))],
    [facts.land, place.land ?? unknown],
    [facts.quake, toldOr(place.quake, words, (zones) => zones.join(', '))],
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
      topM === 0
        ? null
        : words.place.over({ lowM: topM, topM }, heightKnown(document, tops.indexOf(topM))),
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

export function coverDrawing(
  ask: CoverAsk,
  others: readonly SheetListed[],
  words: DrawingWords,
): DrawingSheet {
  const { cover } = words;
  const { wired, site, people } = ask;
  const headline = cover.headline(words.kwp(powerOf(ask)), ask.mount);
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
  const w = (WIDE - BETWEEN) / 2;
  const listed = [{ code: 'G-01', title: words.title('G-01'), many: 1 } as const, ...others];
  const lists: readonly SheetMark[] = [
    ...gridBlock({
      title: cover.list,
      columns: [
        { head: cover.number, share: 0.5, side: 'start', bold: true },
        { head: cover.drawing, share: 1.8, side: 'start' },
        { head: cover.sheets, share: 0.5, side: 'end' },
      ],
      rows: listed.map(({ code, title, many }) => [code, title, words.count(many)]),
    }).at({ x: LEFT, y: LISTS_Y, w }),
    ...gridBlock({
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
    }).at({ x: LEFT + w + BETWEEN, y: LISTS_Y, w }),
  ];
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
      ...lists,
      ...stackOf(
        [
          factsBlock(cover.system, systemFacts(ask, words)),
          factsBlock(cover.site, siteRows(ask, words)),
          factsBlock(cover.people, persons),
        ],
        DRAWING_COLUMN,
      ),
    ],
    views: [],
  };
}
