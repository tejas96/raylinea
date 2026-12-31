import type { MarketSigns } from '../format/drawing-facts';
import type { PanelMarketFacts } from '../format/panel-facts';
import { type BuiltAsk, builtOn } from './drawing-built-on';
import { cablesMarked } from './drawing-cables';
import { changesDrawing } from './drawing-changes';
import { clientDrawing } from './drawing-client';
import { isClouded, unclouded } from './drawing-clouds';
import { type CoverAsk, coverDrawing, type SheetListed } from './drawing-cover';
import { cutsDrawing } from './drawing-cuts';
import { earthDrawing } from './drawing-earth';
import { equipmentLayout } from './drawing-equipment-layout';
import { gaDrawing } from './drawing-ga';
import { tableGapsOf } from './drawing-gaps';
import { holesDrawing } from './drawing-holes';
import { type HouseCertified, housesSeen } from './drawing-houses';
import { jointsDrawing } from './drawing-joints';
import { layoutDrawing } from './drawing-layout';
import { legsDrawing } from './drawing-legs';
import { lightningDrawing } from './drawing-lightning';
import { lineDrawing, needsTransformer } from './drawing-line';
import { loadsDrawing } from './drawing-loads';
import type { LoadsAsk } from './drawing-loads-facts';
import type { SteelAsked } from './drawing-loads-seen';
import { type DrawingPage, type DrawingSheet, type HouseView, VIEWS_SHEET } from './drawing-marks';
import { drawnOnce } from './drawing-once';
import { type PlanAsk, upOf } from './drawing-plan';
import { planOf } from './drawing-planned';
import { readOn } from './drawing-read';
import type { ConnectionNumbers } from './drawing-readers';
import { scheduleDrawing } from './drawing-schedule';
import { sectionDrawing } from './drawing-section';
import { settingDrawing } from './drawing-setting';
import { type ShopSeen, shopSeen } from './drawing-shop';
import { signsDrawing } from './drawing-signs';
import { siteDrawing } from './drawing-site';
import { stepsDrawing } from './drawing-steps';
import { stringsDrawing } from './drawing-strings';
import { COVER_VIEW, houseViewsOf, viewsDrawing } from './drawing-views';
import type { DrawingWords } from './drawing-words';
import { wayOf } from './panel-cross-ways';
import type { DrawnSet } from './site-changes';
import { DRAWING_CODES, type DrawingCode } from './vocabulary';
import { feedsNothing } from './wiring-lines';
import { phasedParts, type WiredAsk, wiringPartsOf } from './wiring-parts';

/**
 * Every drawing of a design: made of the design and of what its steps worked out, with no
 * screen, so a page of the app and a server draw the same.
 */

/** What the drawings read of the design and of the market. */
export interface DrawingAsk extends Omit<CoverAsk, 'scene' | 'tables'> {
  readonly latitude: number;
  readonly panels: Pick<PanelMarketFacts, 'wayM'>;
  /** How wide the market's way to the stairs is, in metres; `null`: it asks none. */
  readonly wayInM: number | null;
  readonly signs: MarketSigns;
  /** `null`: the steel is not made. */
  readonly steel: SteelAsked | null;
  /** The concrete of a block, by its grade. */
  readonly concrete: string;
  /** The days that a block cast on the site waits before steel stands on it. */
  readonly cureDays: number;
}

/** Which drawings a set has, and which of them are not drawn anew. */
export interface SetAsk {
  readonly only: readonly DrawingCode[];
  /**
   * The sheets that a sign names, as they were signed: they stand in the place of those of now. Their clouds are drawn
   * anew: another version may be for construction since.
   */
  readonly signed: readonly DrawingPage[];
  /** The pictures of the 3D that there are, by their names. With one of them missing the 3D views are left out. */
  readonly pictured: ReadonlySet<string> | 'all';
  /** For a power company: what it knows the site by, on the cover. `null`: the set is for another reader. */
  readonly connection: ConnectionNumbers | null;
  /** Only for a set as built: a cloud stands round what is not as it was. */
  readonly built: BuiltAsk<DrawingAsk> | null;
}

/** Makes one drawing of a design: its sheets, none where the design has nothing for it. */
type Maker = () => readonly DrawingSheet[];
const COVER = 'G-01';
/** The cover and the 3D views name the other sheets of their set, so they are drawn after them. */
type Named = typeof COVER | typeof VIEWS_SHEET;
type Makers = Readonly<Record<Exclude<DrawingCode, Named>, Maker>>;
/** The sheets that give the sizes of what the 3D views show. */
const SIZED: readonly DrawingCode[] = ['G-03', 'G-04', 'S-01'];

/**
 * The sheets of a set, with no cover and no 3D views: a drawing that was signed is the one that was signed, with all
 * its sheets. Only what the set asks for is drawn, so nothing in another drawing can stop it.
 */
function setOf(
  makers: Makers,
  { only, signed }: Pick<SetAsk, 'only' | 'signed'>,
): readonly DrawingSheet[] {
  return DRAWING_CODES.flatMap((code): readonly DrawingSheet[] => {
    if (code === COVER || code === VIEWS_SHEET || !only.includes(code)) return [];
    const kept = signed.flatMap(({ code: own, page, views }) =>
      own === code ? [{ code, page, views }] : [],
    );
    return kept.length > 0 ? kept : makers[code]();
  });
}

/** The sheets as the list of the cover has them: each drawing once, with how many sheets it is on. */
function listedOf(sheets: readonly DrawingSheet[], words: DrawingWords): readonly SheetListed[] {
  const many = new Map<DrawingCode, number>();
  for (const { code } of sheets) many.set(code, (many.get(code) ?? 0) + 1);
  return [...many].map(([code, count]) => ({ code, title: words.title(code), many: count }));
}

/** What the electrical drawings say alike: the parts of the wiring, and its cables by their marks. */
function electricOf(wired: WiredAsk) {
  const phased = phasedParts(wired);
  return { phased, parts: wiringPartsOf(wired, phased), cables: cablesMarked(wired, phased) };
}

const NO_SHEETS: Maker = () => [];

/** The makers of the electrical drawings; a design with no wiring has none of them. */
function electricMakers(
  { wired, site, document, mount, standards, signs, yearKwh }: DrawingAsk,
  plan: PlanAsk,
  upDeg: number,
  words: DrawingWords,
) {
  if (wired === null) return null;
  const places = readOn(wired.cables, { shown: document, read: plan.document }, plan.facts);
  const electric = { document, site, wired, ...electricOf(wired), places };
  // With no inverter there is nothing to switch off, and nothing to tell a customer.
  const powered = !feedsNothing(wired);
  const placed = { ...electric, plan, upDeg };
  return {
    electric,
    makers: {
      'E-01': powered ? () => clientDrawing({ ...electric, yearKwh }, words) : NO_SHEETS,
      'E-02': () => lineDrawing(electric, words),
      'E-03': () => stringsDrawing(placed, words),
      'E-04': () => equipmentLayout(placed, words),
      'E-05': () => earthDrawing(placed, words),
      'E-06': () => lightningDrawing(placed, words),
      'E-07': () => scheduleDrawing({ ...electric, standards }, words),
      'E-08': powered
        ? () => signsDrawing({ ...placed, mount, standards, signs }, words)
        : NO_SHEETS,
    },
  };
}
type ElectricMakers = NonNullable<ReturnType<typeof electricMakers>>['makers'];

const NO_ELECTRIC: ElectricMakers = {
  ...{ 'E-01': NO_SHEETS, 'E-02': NO_SHEETS, 'E-03': NO_SHEETS, 'E-04': NO_SHEETS },
  ...{ 'E-05': NO_SHEETS, 'E-06': NO_SHEETS, 'E-07': NO_SHEETS, 'E-08': NO_SHEETS },
};

type SteelCode = Extract<DrawingCode, `S-${string}`>;
const NO_STEEL: Readonly<Record<SteelCode, Maker>> = {
  ...{ 'S-01': NO_SHEETS, 'S-02': NO_SHEETS, 'S-03': NO_SHEETS, 'S-04': NO_SHEETS },
  ...{ 'S-05': NO_SHEETS, 'S-06': NO_SHEETS, 'S-07': NO_SHEETS },
};

/** The makers of the drawings of the steel. What the sheets of the workshop and the crew share is worked out once, and only for them. */
function steelMakers(
  ask: LoadsAsk,
  isWired: boolean,
  words: DrawingWords,
): Readonly<Record<SteelCode, Maker>> {
  let seen: ShopSeen | null = null;
  const shop = () => {
    seen ??= shopSeen(ask);
    return seen;
  };
  return {
    'S-01': () => gaDrawing(ask, words),
    'S-02': () => legsDrawing(ask, words),
    'S-03': () => jointsDrawing({ ask, shop: shop() }, words),
    'S-04': () => cutsDrawing(shop(), words),
    'S-05': () => holesDrawing(shop(), words),
    'S-06': () => loadsDrawing(ask, words),
    'S-07': () => stepsDrawing({ ...ask, isWired }, shop(), words),
  };
}

function makersOf(ask: DrawingAsk, plan: PlanAsk, words: DrawingWords): Makers {
  const { panels, wayInM, mount, steel, legs, site } = ask;
  const { document, facts, scene, tables } = plan;
  const upDeg = upOf(document, tables);
  const wired = electricMakers(ask, plan, upDeg, words);
  const transformer = wired !== null && needsTransformer(wired.electric);
  return {
    'G-02': () => siteDrawing({ ...plan, upDeg, places: wired?.electric.places ?? null }, words),
    'G-03': () =>
      layoutDrawing(
        {
          ...{ ...plan, upDeg, wayInM, legs, walkM: wayOf(document, panels) },
          gaps: tableGapsOf(document, facts, scene, tables),
        },
        words,
      ),
    'G-04': () => sectionDrawing({ plan, upDeg, steel, place: site.pin }, words),
    'G-06':
      mount === 'ground'
        ? () => settingDrawing({ ...plan, upDeg, steel, pin: site.pin, transformer }, words)
        : NO_SHEETS,
    ...(wired?.makers ?? NO_ELECTRIC),
    ...(steel === null
      ? NO_STEEL
      : steelMakers({ ...ask, ...plan, steel, upDeg }, wired !== null, words)),
  };
}

/**
 * The buildings of a design, each with what its roof certificate says; none where the panels stand on the ground, or
 * before there is steel.
 */
export function housesOf(ask: DrawingAsk, words: DrawingWords): readonly HouseCertified[] {
  const { mount, steel } = ask;
  return mount === 'ground' || steel === null
    ? []
    : housesSeen({ ...ask, ...planOf(ask), steel }, words);
}

/** For a set of sheets that shows no picture of the 3D. */
export const NOT_PICTURED: ReadonlySet<string> = new Set();

/** The pictures of the 3D that the drawings of a design have a room for. */
export const viewsAskedOf = (
  ask: Pick<DrawingAsk, 'document' | 'facts' | 'latitude' | 'legs'>,
): readonly HouseView[] => houseViewsOf({ ...planOf(ask), legs: ask.legs });

/** The sheets of a set with its 3D views in their place, where every picture of them is there. */
function withViews(
  others: readonly DrawingSheet[],
  ask: DrawingAsk,
  plan: PlanAsk,
  has: (picture: string) => boolean,
  words: DrawingWords,
): readonly DrawingSheet[] {
  const sizesOn = SIZED.filter((sized) => others.some(({ code }) => code === sized));
  const views = viewsDrawing({ ...ask, ...plan, sizesOn }, words);
  if (!views.every(({ pictures = [] }) => pictures.every(({ key }) => has(key)))) return others;
  return [...others, ...views].sort(
    (a, b) => DRAWING_CODES.indexOf(a.code) - DRAWING_CODES.indexOf(b.code),
  );
}

/** The sheets of a set, with its 3D views and without its cover. */
function drawnOf(
  ask: DrawingAsk,
  plan: PlanAsk,
  { only, signed, pictured }: Omit<SetAsk, 'connection' | 'built'>,
  words: DrawingWords,
): readonly DrawingSheet[] {
  const others = setOf(makersOf(ask, plan, words), { only, signed });
  const has = (picture: string) => pictured === 'all' || pictured.has(picture);
  return only.includes(VIEWS_SHEET) ? withViews(others, ask, plan, has, words) : others;
}

/** The sheets of a set in their order, with no frame yet. */
export const drawingPagesOf = (
  ask: DrawingAsk,
  words: DrawingWords,
  set: SetAsk,
): readonly DrawingPage[] => drawnSetOf(ask, words, set).pages;

/** The same, with what is not as it was. */
export function drawnSetOf(
  ask: DrawingAsk,
  words: DrawingWords,
  { connection, built, signed, only, pictured }: SetAsk,
): DrawnSet {
  const plan = planOf(ask);
  const clouded = new Set(signed.filter(isClouded).map(({ code }) => code));
  const now = drawnOf(ask, plan, { only, pictured, signed: signed.map(unclouded) }, words);
  const { drawings, told } =
    built === null
      ? { drawings: now, told: null }
      : builtOn(built, {
          ...{ ask, drawings: now },
          signed: new Set(signed.flatMap(({ code }) => (clouded.has(code) ? [] : [code]))),
          // Of its 3D only the words are compared, so no picture is awaited.
          drawnOf: (before) =>
            drawnOnce(before, { only, words }, () =>
              drawnOf(before, planOf(before), { only, pictured: 'all', signed: [] }, words),
            ),
        });
  const further = told === null ? [] : changesDrawing(told, words);
  const cover = () =>
    coverDrawing(
      { ...ask, ...plan },
      {
        ...{ others: listedOf(drawings, words), own: 1 + further.length, connection },
        pictured: pictured === 'all' || pictured.has(COVER_VIEW),
      },
      words,
    );
  const sheets = [...(only.includes(COVER) ? [cover(), ...further] : []), ...drawings];
  const pages = sheets.map((sheet) => {
    const alike = sheets.filter(({ code }) => code === sheet.code);
    const part = alike.length === 1 ? null : words.sheetOf(alike.indexOf(sheet) + 1, alike.length);
    return { ...sheet, title: words.title(sheet.code), part };
  });
  return { pages, told };
}
