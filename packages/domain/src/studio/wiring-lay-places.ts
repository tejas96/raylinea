import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { InverterModel, WiredBox, WirePlace } from './wiring';
import { batterySizeOf } from './wiring-battery';
import { boardsOf, boardsPlaced, mainGroupsOf } from './wiring-boards';
import { placeReadOf } from './wiring-box-place';
import type { WiringGround } from './wiring-ground';
import { rowSizesOn } from './wiring-guards';
import type { BoxId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { growsPast, type PlacedThing, standSizeOf } from './wiring-stand-size';
import { METER_ROOM_M, type StandsAsk, type Stood, standsOf } from './wiring-stands';

/** Where the inverters of a new wiring stand: what a person placed stays, the rest is laid. */

/** An inverter as it is asked: a new one, or one of the design, which keeps its name. */
export interface AskedBox {
  /** Its place in the ask's `models`. */
  readonly model: number;
  readonly was?: WiredBox['id'];
  /** A person's once they picked its size: the studio then never picks another. */
  readonly setBy: WiredBox['setBy'];
  /** It stays where it stands, whoever placed it. */
  readonly stays?: boolean;
}

export interface PlacesAsk {
  /** With its rows, and with the wiring that the new one takes the place of. */
  readonly document: StudioDocument;
  readonly models: readonly Omit<InverterModel, 'id'>[];
  readonly boxes: readonly AskedBox[];
  /** The site has no meter: nothing joins the street. */
  readonly offGrid: boolean;
  readonly rules: WiringRules;
}

/** The batteries that stay: the one on the grid's side, and that of each inverter that keeps its name. */
const batteriesOf = (
  wiring: StudioDocument['wiring'],
  boxes: readonly AskedBox[],
): readonly PlacedThing[] =>
  (wiring?.batteries ?? []).flatMap((battery) => {
    const { joins, place } = battery;
    const stays = joins === 'ac' || boxes.some(({ was }) => was === joins.box);
    return stays ? [{ place, size: batterySizeOf(battery) }] : [];
  });

/** The boards a person moved that serve an inverter that keeps its place: one that is laid anew has its row first. */
const boardsStaying = (
  wiring: StudioDocument['wiring'],
  boxes: readonly AskedBox[],
  own: readonly unknown[],
): readonly PlacedThing[] => {
  const stay = new Set(boxes.flatMap(({ was }, i) => (own[i] === undefined ? [] : [was])));
  return boardsPlaced(wiring?.boards?.filter(({ boxes: of }) => of.some((id) => stay.has(id))));
};

/**
 * The place each inverter keeps: the one a person gave it, or its own where all that stand stay. One of its
 * model stays there, whatever is wrong with it; a bigger one only where it has room too, or the studio
 * itself would make a wiring that may not be.
 */
function ownPlaces(
  { surfaces }: WiringGround,
  { document, boxes, models }: PlacesAsk,
): readonly (PlacedThing | undefined)[] {
  const { wiring } = document;
  const asked = boxes.map(({ was, model, stays }) => {
    const box = wiring?.boxes.find(({ id }) => id === was);
    const spec = models[model]?.spec;
    const had = wiring?.models.find(({ id }) => id === box?.model)?.spec;
    if (box === undefined || spec === undefined || had === undefined) return undefined;
    if (!stays && box.place.setBy !== 'person') return undefined;
    const size = standSizeOf(spec);
    return { place: box.place, size, grows: growsPast(size, standSizeOf(had)) };
  });
  const kept: PlacedThing[] = [
    ...asked.flatMap((one) => (one === undefined || one.grows ? [] : [one])),
    ...batteriesOf(wiring, boxes),
    ...boardsStaying(wiring, boxes, asked),
  ];
  return asked.map((one) => {
    if (one === undefined || !one.grows) return one;
    if (placeReadOf(document, surfaces, one, kept).refused !== null) return undefined;
    kept.push(one);
    return one;
  });
}

/** What stands already and stays: the boxes a person moved with the boards of those, the batteries and the meter. */
function stoodOf(
  { document: { wiring }, boxes }: PlacesAsk,
  own: readonly (PlacedThing | undefined)[],
): readonly Stood[] {
  if (wiring === undefined) return [];
  const stays = [
    ...own.flatMap((one) => one ?? []),
    ...batteriesOf(wiring, boxes),
    ...boardsStaying(wiring, boxes, own),
  ];
  const meter = wiring.joins ?? wiring.meter;
  return [
    ...(meter === undefined ? [] : [{ place: meter, wideM: METER_ROOM_M }]),
    ...stays.map(({ place, size }) => ({ place, wideM: size.wideM + size.sideM })),
  ];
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
export function placesOf(
  ground: WiringGround,
  ask: PlacesAsk,
  panelsOf: readonly (readonly GroundPoint[])[],
): { readonly places: readonly WirePlace[]; readonly meter: WirePlace | null } | null {
  const { document, boxes, models } = ask;
  const { surfaces, sunOn } = ground;
  const own = ownPlaces(ground, ask);
  const lastOwn = own.findLast((one) => one !== undefined)?.place;
  const free = boxes.flatMap((box, i) => (own[i] === undefined ? [{ box, i }] : []));
  const sizeOf = rowSizesOn(document);
  const sizes = free.map(({ box }) => {
    const spec = models[box.model]?.spec;
    return spec === undefined ? null : sizeOf(spec);
  });
  if (sizes.some((size) => size === null)) return null;
  const meter = document.wiring?.joins ?? document.wiring?.meter;
  const at: StandsAsk = {
    ...{ document, surfaces, sunOn },
    meter: ask.offGrid ? null : (meter?.at ?? null),
    stood: stoodOf(ask, own),
  };
  // While every box is laid anew they stand in the groups that share a board.
  const boards =
    free.length < boxes.length
      ? undefined
      : mainGroupsOf(boxes, ({ model }) => models[model]?.spec, ask.rules.facts.supply)
          .flatMap(boardsOf)
          .map((board) => board.length);
  const near = free.map(({ i }) => (lastOwn === undefined ? (panelsOf[i] ?? []) : [lastOwn.at]));
  const from = lastOwn === undefined ? firstNow(document, boxes[0]?.was) : undefined;
  const stands = standsOf(
    { ...at, from, boards },
    sizes.flatMap((size) => size ?? []),
    near,
  );
  if (stands === null) return null;
  const laid = new Map(free.map(({ i }, n) => [i, stands.boxes[n]]));
  const places = boxes.flatMap((_, i) => own[i]?.place ?? laid.get(i) ?? []);
  return places.length === boxes.length ? { places, meter: stands.meter } : null;
}
