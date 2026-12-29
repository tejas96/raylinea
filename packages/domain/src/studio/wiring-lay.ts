import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { buildingsOf } from './roof-buildings';
import { endsOnBox, type StudioWiring, type WiredString, type WiringAir } from './wiring';
import type { WiringGround } from './wiring-ground';
import { rowSizesOn } from './wiring-guards';
import type { StringId } from './wiring-ids';
import { type PlacesAsk, placesOf } from './wiring-lay-places';
import { linesBeside } from './wiring-lines';
import { type PlannedString, type WiringPlan, wiringPlanOf } from './wiring-maker';
import { type BoxHeld, type MakerBox, makerBoxOf } from './wiring-maker-box';
import { type RoofPanels, roofPanelsOf } from './wiring-maker-groups';
import { panelKey, panelsOfRuns } from './wiring-runs';
import type { NotLaid } from './wiring-shapes';
import { siteKw, type WiringSite, wiringSiteOf } from './wiring-site';
import { BOXES_IN_ROW } from './wiring-stands';
import { phasesOrGuess } from './wiring-supply';
import { type LaidLine, type TakenBox, wiringTaken } from './wiring-taken';
import { orderAlongWalls } from './wiring-wall-order';

/**
 * A plan of the maker as a whole wiring: each inverter at a place, each string on its
 * input, and the meter where the studio guesses it. The offer, − and + on the inverters, *Change* and
 * *Share evenly* all come from here.
 */

export interface LayAsk extends PlacesAsk {
  /** Strings made by hand that stay as they are. */
  readonly stays: readonly StringId[];
  readonly air: WiringAir;
  /** What the site's meter has; `null` while nobody told. */
  readonly phases: 1 | 3 | null;
  /** Panels in shade for much of the day, by key; none while their sun is not known. */
  readonly dark: readonly string[];
}

/** A wiring that was laid, with what the maker says of it. */
export interface WiringLaid {
  readonly wiring: StudioWiring;
  readonly plan: Pick<WiringPlan, 'left' | 'boxes' | 'spread' | 'crosses'>;
}

export type LayAnswer =
  | { readonly ok: true; readonly laid: WiringLaid }
  | { readonly ok: false; readonly why: NotLaid };

const W_PER_KW = 1000;

/** The panels a maker may use: none left out by a person, none on a string that stays. */
export function panelsToLay(
  { document, dark }: Pick<LayAsk, 'document' | 'dark'>,
  site: WiringSite,
  stays: readonly WiredString[] = [],
): RoofPanels {
  const kept = [...(document.wiring?.leftOut ?? []), ...stays.flatMap(({ runs }) => runs)];
  const buildings = new Map(
    buildingsOf(document).flatMap(({ members }, building) =>
      members.flatMap((roof) => {
        const id = document.roofs[roof]?.id;
        return id === undefined ? [] : [[id, building] as const];
      }),
    ),
  );
  return roofPanelsOf(document, site, {
    without: new Set(panelsOfRuns(kept).map(panelKey)),
    dark: new Set(dark),
    buildingOf: (roof) => buildings.get(roof ?? '') ?? -1,
  });
}

/**
 * The strings of many boxes given to them in the order they stand along the walls, so one board's boxes stand
 * beside each other and the numbers go round the building. Only boxes of one model give each other theirs,
 * and one that a person placed, or that holds strings that stay, keeps its own.
 */
function inWallOrder(
  ground: WiringGround,
  ask: LayAsk,
  site: WiringSite,
  { strings }: Pick<WiringPlan, 'strings'>,
  stays: readonly WiredString[],
) {
  const { boxes, models, document } = ask;
  const panelsOf = (of: readonly PlannedString[]) => {
    const on = boxes.map((): GroundPoint[] => []);
    for (const { box, panels } of of) on[box]?.push(...panels.map(site.spot));
    return on;
  };
  const near = panelsOf(strings);
  if (boxes.length <= BOXES_IN_ROW || strings.length === 0) return { strings, panelsOf: near };
  const sizeOf = rowSizesOn(document);
  const sizes = boxes.flatMap(({ model }) => {
    const spec = models[model]?.spec;
    return spec === undefined ? [] : [sizeOf(spec)];
  });
  const { wiring } = document;
  const holds = new Set(stays.flatMap(({ to }) => (endsOnBox(to) ? [to.box] : [])));
  for (const { id, place } of wiring?.boxes ?? []) if (place.setBy === 'person') holds.add(id);
  const meter = (wiring?.joins ?? wiring?.meter)?.at ?? null;
  const at = { document, surfaces: ground.surfaces, sunOn: ground.sunOn, meter };
  const order = orderAlongWalls(at, sizes, near).filter((i) => {
    const was = boxes[i]?.was;
    return was === undefined || !holds.has(was);
  });
  const next = new Map<number, number>();
  for (const model of new Set(boxes.map((box) => box.model))) {
    const mine = order.filter((i) => boxes[i]?.model === model);
    const numbers = [...mine].sort((a, b) => a - b);
    for (const [n, from] of mine.entries()) next.set(from, numbers[n] ?? from);
  }
  const given = strings.map((string) => ({ ...string, box: next.get(string.box) ?? string.box }));
  return { strings: given, panelsOf: panelsOf(given) };
}

/** What a wiring holds beside the plan of its strings: those that stay, and the lines of small inverters. */
export interface LaidBeside {
  readonly strings?: readonly WiredString[];
  readonly lines?: readonly LaidLine[];
}

/** A plan of the maker for the boxes asked, as a whole wiring; `null` where it cannot stand or be kept. */
export function wiringLaidOf(
  ground: WiringGround,
  ask: LayAsk,
  site: WiringSite,
  plan: Pick<WiringPlan, 'strings' | 'left' | 'boxes' | 'spread' | 'crosses'>,
  { strings: stays = [], lines = [] }: LaidBeside = {},
): LayAnswer {
  const { document, models, boxes, air, rules } = ask;
  const { strings, panelsOf } = inWallOrder(ground, ask, site, plan, stays);
  const stands = placesOf(ground, ask, panelsOf);
  if (stands === null) return { ok: false, why: 'no_place' };
  const wiring = wiringTaken(document, {
    boxes: boxes.flatMap(({ model, was, setBy, stays: here }, i): TakenBox[] => {
      const place = stands.places[i];
      return place === undefined
        ? []
        : [{ model, ...(was && { was }), place, setBy, stays: here === true }];
    }),
    ...{ models, strings, lines, stays, air },
    meter: ask.offGrid ? null : stands.meter,
    offGrid: ask.offGrid,
    phases: phasesOrGuess(ask.phases, siteKw(document), rules.facts.supply),
  });
  if (wiring === null) return { ok: false, why: 'full' };
  const { left, boxes: loads, spread, crosses } = plan;
  return { ok: true, laid: { wiring, plan: { left, boxes: loads, spread, crosses } } };
}

/** What each box holds on strings that stay: the inputs they take, and their panels' kW. */
function heldOf({ boxes }: LayAsk, site: WiringSite, stays: readonly WiredString[]) {
  return boxes.map(({ was }): BoxHeld => {
    const mine = stays.filter(({ to }) => 'box' in to && to.box === was);
    const watts = mine
      .flatMap(({ runs }) => panelsOfRuns(runs))
      .reduce((sum, panel) => sum + (site.kind(panel)?.spec.watt ?? 0), 0);
    return {
      inputs: new Set(mine.flatMap(({ to }) => ('box' in to ? [to.input] : []))),
      kw: watts / W_PER_KW,
    };
  });
}

/** Lines of small inverters beside the boxes stay as they are: a share is of the panels on strings. */
export const besideOf = ({ wiring }: Pick<StudioDocument, 'wiring'>): readonly WiredString[] =>
  wiring === undefined ? [] : linesBeside(wiring);

/** The roof shared over the boxes asked: − and +, *Change*, *Share over the others*, *Share evenly*. */
export function wiringShared(ground: WiringGround, ask: LayAsk): LayAnswer {
  const { document, models, boxes, air, rules } = ask;
  const site = wiringSiteOf(document);
  const names = new Set(boxes.map(({ was }) => was));
  const wanted = new Set(ask.stays);
  const own = (document.wiring?.strings ?? []).filter(
    ({ id, to }) => wanted.has(id) && endsOnBox(to) && names.has(to.box),
  );
  const stays = [...own, ...besideOf(document)];
  const panels = panelsToLay(ask, site, stays);
  const held = heldOf(ask, site, stays);
  // Inverters of one model that hold nothing are one to the maker: what it learns of one goes for all.
  const alike = new Map<number, MakerBox | null>();
  const made = boxes.map(({ model }, i) => {
    const spec = models[model]?.spec;
    if (spec?.kind !== 'inverter') return null;
    const mine = held[i];
    const empty = mine === undefined || (mine.inputs.size === 0 && mine.kw === 0);
    const same = empty ? alike.get(model) : undefined;
    if (same !== undefined) return same;
    const box = makerBoxOf(spec, { sorts: panels.sorts, air, rules }, mine);
    if (empty) alike.set(model, box);
    return box;
  });
  if (made.some((box) => box === null)) return { ok: false, why: 'no_length' };
  const answer = wiringPlanOf(
    panels,
    made.flatMap((box) => box ?? []),
  );
  return answer.ok ? wiringLaidOf(ground, ask, site, answer.plan, { strings: stays }) : answer;
}
