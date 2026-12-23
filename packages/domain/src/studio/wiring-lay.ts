import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { buildingsOf } from './roof-buildings';
import {
  endsOnBox,
  type InverterModel,
  type StudioWiring,
  type WiredBox,
  type WiredString,
  type WirePlace,
  type WiringAir,
} from './wiring';
import { type PlacedThing, placeReadOf } from './wiring-box-place';
import type { WiringGround } from './wiring-ground';
import type { BoxId, StringId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { type PlannedString, type WiringPlan, wiringPlanOf } from './wiring-maker';
import { type BoxHeld, type MakerBox, makerBoxOf } from './wiring-maker-box';
import { type RoofPanels, roofPanelsOf } from './wiring-maker-groups';
import { panelKey, panelsOfRuns } from './wiring-runs';
import type { NotLaid } from './wiring-shapes';
import { siteKw, type WiringSite, wiringSiteOf } from './wiring-site';
import { growsPast, standSizeOf } from './wiring-stand-size';
import { BOXES_IN_ROW, METER_ROOM_M, type StandsAsk, type Stood, standsOf } from './wiring-stands';
import { phasesOrGuess } from './wiring-supply';
import { type TakenBox, wiringTaken } from './wiring-taken';
import { orderAlongWalls } from './wiring-wall-order';

/**
 * A plan of the maker as a whole wiring (`T-M05-006`): each inverter at a place, each string on its
 * input, and the meter where the studio guesses it. The offer, − and + on the inverters, *Change* and
 * *Share evenly* all come from here.
 */

/** An inverter as it is asked: a new one, or one of the design, which keeps its name. */
export interface AskedBox {
  /** Its place in the ask's `models`. */
  readonly model: number;
  readonly was?: WiredBox['id'];
  /** A person's once they picked its size: the studio then never picks another. */
  readonly setBy: WiredBox['setBy'];
}

export interface LayAsk {
  /** With its rows, and with the wiring that the new one takes the place of. */
  readonly document: StudioDocument;
  readonly models: readonly Omit<InverterModel, 'id'>[];
  readonly boxes: readonly AskedBox[];
  /** Strings made by hand that stay as they are. */
  readonly stays: readonly StringId[];
  readonly air: WiringAir;
  /** What the site's meter has; `null` while nobody told. */
  readonly phases: 1 | 3 | null;
  /** Panels in shade for much of the day, by key; none while their sun is not known. */
  readonly dark: readonly string[];
  readonly rules: WiringRules;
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
 * The place a person gave each inverter. One of its model stays there, whatever is wrong with it; a bigger
 * one only where it has room too, or the studio itself would make a wiring that may not be.
 */
function ownPlaces(
  { surfaces }: WiringGround,
  { document, boxes, models }: LayAsk,
): readonly (PlacedThing | undefined)[] {
  const { wiring } = document;
  const asked = boxes.map(({ was, model }) => {
    const box = wiring?.boxes.find(({ id }) => id === was);
    const spec = models[model]?.spec;
    const had = wiring?.models.find(({ id }) => id === box?.model)?.spec;
    if (box?.place.setBy !== 'person' || spec === undefined || had === undefined) return undefined;
    const size = standSizeOf(spec);
    return { place: box.place, size, grows: growsPast(size, standSizeOf(had)) };
  });
  const kept: PlacedThing[] = asked.flatMap((one) => (one === undefined || one.grows ? [] : [one]));
  return asked.map((one) => {
    if (one === undefined || !one.grows) return one;
    if (placeReadOf(document, surfaces, one, kept).refused !== null) return undefined;
    kept.push(one);
    return one;
  });
}

/** What stands already and stays: the boxes a person moved, and the meter. */
function stoodOf(
  { document: { wiring } }: LayAsk,
  own: readonly (PlacedThing | undefined)[],
): readonly Stood[] {
  if (wiring === undefined) return [];
  const moved = own.flatMap((one) =>
    one === undefined ? [] : [{ place: one.place, wideM: one.size.wideM + one.size.sideM }],
  );
  const meter = wiring.joins ?? wiring.meter;
  return [...(meter === undefined ? [] : [{ place: meter, wideM: METER_ROOM_M }]), ...moved];
}

/** Where the first box stands now, with the room it takes along its wall. */
function firstNow({ wiring }: StudioDocument, was: BoxId | undefined): StandsAsk['from'] {
  const box = wiring?.boxes.find(({ id }) => id === was);
  const spec = wiring?.models.find(({ id }) => id === box?.model)?.spec;
  if (box === undefined || spec === undefined) return undefined;
  const { wideM, sideM } = standSizeOf(spec);
  return { place: box.place, leftM: (wideM + sideM) / 2 };
}

/** A place for each box: a person's own stays, the others are laid anew, beside it where there is one. */
function placed(
  ground: WiringGround,
  ask: LayAsk,
  panelsOf: readonly (readonly GroundPoint[])[],
): { readonly places: readonly WirePlace[]; readonly meter: WirePlace | null } | null {
  const { document, boxes, models } = ask;
  const { surfaces, sunOn } = ground;
  const own = ownPlaces(ground, ask);
  const lastOwn = own.findLast((one) => one !== undefined)?.place;
  const free = boxes.flatMap((box, i) => (own[i] === undefined ? [{ box, i }] : []));
  const sizes = free.map(({ box }) => {
    const spec = models[box.model]?.spec;
    return spec === undefined ? null : standSizeOf(spec);
  });
  if (sizes.some((size) => size === null)) return null;
  const meter = document.wiring?.joins ?? document.wiring?.meter;
  const at: StandsAsk = {
    ...{ document, surfaces, sunOn },
    meter: document.wiring?.grid === 'none' ? null : (meter?.at ?? null),
    stood: stoodOf(ask, own),
  };
  const near = free.map(({ i }) => (lastOwn === undefined ? (panelsOf[i] ?? []) : [lastOwn.at]));
  const from = lastOwn === undefined ? firstNow(document, boxes[0]?.was) : undefined;
  const stands = standsOf(
    { ...at, from },
    sizes.flatMap((size) => size ?? []),
    near,
  );
  if (stands === null) return null;
  const laid = new Map(free.map(({ i }, n) => [i, stands.boxes[n]]));
  const places = boxes.flatMap((_, i) => own[i]?.place ?? laid.get(i) ?? []);
  return places.length === boxes.length ? { places, meter: stands.meter } : null;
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
  if (boxes.length <= BOXES_IN_ROW) return { strings, panelsOf: near };
  const sizes = boxes.flatMap(({ model }) => {
    const spec = models[model]?.spec;
    return spec === undefined ? [] : [standSizeOf(spec)];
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

/** A plan of the maker for the boxes asked, as a whole wiring; `null` where it cannot stand or be kept. */
export function wiringLaidOf(
  ground: WiringGround,
  ask: LayAsk,
  site: WiringSite,
  plan: WiringPlan,
  stays: readonly WiredString[] = [],
): LayAnswer {
  const { document, models, boxes, air, rules } = ask;
  const { strings, panelsOf } = inWallOrder(ground, ask, site, plan, stays);
  const stands = placed(ground, ask, panelsOf);
  if (stands === null) return { ok: false, why: 'no_place' };
  const wiring = wiringTaken(document, {
    boxes: boxes.flatMap(({ model, was, setBy }, i): TakenBox[] => {
      const place = stands.places[i];
      return place === undefined ? [] : [{ model, ...(was && { was }), place, setBy }];
    }),
    ...{ models, strings, stays, air },
    meter: stands.meter,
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

/** The roof shared over the boxes asked: − and +, *Change*, *Share over the others*, *Share evenly*. */
export function wiringShared(ground: WiringGround, ask: LayAsk): LayAnswer {
  const { document, models, boxes, air, rules } = ask;
  const site = wiringSiteOf(document);
  const names = new Set(boxes.map(({ was }) => was));
  const wanted = new Set(ask.stays);
  const stays = (document.wiring?.strings ?? []).filter(
    ({ id, to }) => wanted.has(id) && 'box' in to && names.has(to.box),
  );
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
  return answer.ok ? wiringLaidOf(ground, ask, site, answer.plan, stays) : answer;
}
