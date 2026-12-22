import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { cellsOf } from './panel-rows';
import { buildingsOf } from './roof-buildings';
import type {
  InverterModel,
  StudioWiring,
  WiredBox,
  WiredString,
  WirePlace,
  WiringAir,
} from './wiring';
import type { WiringGround } from './wiring-ground';
import type { StringId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { type NoPlan, type PlannedString, type WiringPlan, wiringPlanOf } from './wiring-maker';
import { type BoxHeld, makerBoxOf } from './wiring-maker-box';
import { type RoofPanels, roofPanelsOf } from './wiring-maker-groups';
import { panelKey, panelsOfRuns } from './wiring-runs';
import { type WiringSite, wiringSiteOf } from './wiring-site';
import { standSizeOf } from './wiring-stand-size';
import {
  BOXES_IN_ROW,
  METER_ROOM_M,
  orderAlongWalls,
  type StandsAsk,
  type Stood,
  standsOf,
} from './wiring-stands';
import { phasesOrGuess } from './wiring-supply';
import { type TakenBox, wiringTaken } from './wiring-taken';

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

/** Why none was laid: the maker's reason, no place for an inverter, or more than a design holds. */
export type NotLaid = NoPlan | 'no_place' | 'full';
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

/** What stands already and stays: the boxes a person moved, and the meter. */
function stoodOf({ document, boxes }: LayAsk): readonly Stood[] {
  const { wiring } = document;
  if (wiring === undefined) return [];
  const kept = new Set(boxes.map(({ was }) => was));
  const moved = wiring.boxes.flatMap(({ id, model, place }) => {
    const spec = wiring.models.find((each) => each.id === model)?.spec;
    if (!kept.has(id) || place.setBy !== 'person' || spec === undefined) return [];
    const { wideM, sideM } = standSizeOf(spec);
    return [{ place, wideM: wideM + sideM }];
  });
  const meter = wiring.joins ?? wiring.meter;
  return [...(meter === undefined ? [] : [{ place: meter, wideM: METER_ROOM_M }]), ...moved];
}

/** A place for each box: a person's own stays, the others are laid anew, beside it where there is one. */
function placed(
  ground: WiringGround,
  ask: LayAsk,
  panelsOf: readonly (readonly GroundPoint[])[],
): { readonly places: readonly WirePlace[]; readonly meter: WirePlace | null } | null {
  const { document, boxes, models } = ask;
  const { surfaces, sunOn } = ground;
  const before = new Map((document.wiring?.boxes ?? []).map((box) => [box.id, box.place]));
  const own = boxes.map(({ was }) => {
    const place = was === undefined ? undefined : before.get(was);
    return place?.setBy === 'person' ? place : undefined;
  });
  const lastOwn = own.findLast((place) => place !== undefined);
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
    stood: stoodOf(ask),
  };
  const near = free.map(({ i }) => (lastOwn === undefined ? (panelsOf[i] ?? []) : [lastOwn.at]));
  const stands = standsOf(
    at,
    sizes.flatMap((size) => size ?? []),
    near,
  );
  if (stands === null) return null;
  const laid = new Map(free.map(({ i }, n) => [i, stands.boxes[n]]));
  const places = boxes.flatMap((_, i) => own[i] ?? laid.get(i) ?? []);
  return places.length === boxes.length ? { places, meter: stands.meter } : null;
}

/** Many boxes in the order they stand along the walls, so one board's boxes stand beside each other. */
function inWallOrder(
  ground: WiringGround,
  ask: LayAsk,
  site: WiringSite,
  strings: readonly PlannedString[],
) {
  const { boxes, models, document } = ask;
  const panelsOf = boxes.map((_, u) =>
    strings.filter(({ box }) => box === u).flatMap(({ panels }) => panels.map(site.spot)),
  );
  // One that stands already keeps its number.
  if (boxes.length <= BOXES_IN_ROW || boxes.some(({ was }) => was !== undefined)) {
    return { boxes, strings, panelsOf };
  }
  const sizes = boxes.flatMap(({ model }) => {
    const spec = models[model]?.spec;
    return spec === undefined ? [] : [standSizeOf(spec)];
  });
  const at = { document, surfaces: ground.surfaces, sunOn: ground.sunOn, meter: null };
  const order = orderAlongWalls(at, sizes, panelsOf);
  const next = new Map(order.map((from, to) => [from, to]));
  return {
    boxes: order.flatMap((from) => boxes[from] ?? []),
    strings: strings.map((string) => ({ ...string, box: next.get(string.box) ?? string.box })),
    panelsOf: order.map((from) => panelsOf[from] ?? []),
  };
}

/** A plan of the maker for the boxes asked, as a whole wiring; `null` where it cannot stand or be kept. */
export function wiringLaidOf(
  ground: WiringGround,
  ask: LayAsk,
  site: WiringSite,
  plan: WiringPlan,
  stays: readonly WiredString[] = [],
): LayAnswer {
  const { document, models, air, rules } = ask;
  const { boxes, strings, panelsOf } = inWallOrder(ground, ask, site, plan.strings);
  const stands = placed(ground, { ...ask, boxes }, panelsOf);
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

/** All panels of a design, in kW. */
export function siteKw({ panels }: Pick<StudioDocument, 'panels'>): number {
  const watts = new Map((panels?.kinds ?? []).map(({ id, spec }) => [id, spec.watt ?? 0]));
  const all = (panels?.rows ?? []).reduce(
    (sum, row) => sum + (watts.get(row.kind) ?? 0) * (cellsOf(row) - row.out.length),
    0,
  );
  return all / W_PER_KW;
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
  const made = boxes.map(({ model }, i) => {
    const spec = models[model]?.spec;
    return spec?.kind === 'inverter'
      ? makerBoxOf(spec, { sorts: panels.sorts, air, rules }, held[i])
      : null;
  });
  if (made.some((box) => box === null)) return { ok: false, why: 'no_length' };
  const answer = wiringPlanOf(
    panels,
    made.flatMap((box) => box ?? []),
  );
  return answer.ok ? wiringLaidOf(ground, ask, site, answer.plan, stays) : answer;
}
