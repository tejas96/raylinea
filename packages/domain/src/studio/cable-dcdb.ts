import type { CableEnd } from './cable-ends';
import { wayThrough } from './cable-grid';
import type { CableNet } from './cable-net';
import { type CableSurfaces, raised, times, UP } from './cable-surfaces';
import { wayThen } from './cable-tree';
import type { CableWay, DcdbStand, WiringCables } from './cables';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { ModelPoint } from './roof-scene';
import { between } from './roof-shape';
import type { StudioWiring, WiredBox, WirePlace } from './wiring';
import { batterySizeOf } from './wiring-battery';
import { besideOf, movedTo, onItsWall } from './wiring-board-stands';
import { dcdbOf } from './wiring-boards';
import { placeReadOf } from './wiring-box-place';
import { dcdbBoxesOf } from './wiring-guards';
import { cablesOfStrings, cablesReachM, stringCountOn } from './wiring-lanes';
import type { WiringRules } from './wiring-lengths';
import { minus, plus } from './wiring-places';
import { COMBINER_CASE, DCDB_GAP_M, SMALL_CASE, sizeOfModel } from './wiring-stand-size';
import { freeStands, lowPanelsOf, type Standing } from './wiring-stands-free';
import { wallOfPlace } from './wiring-wall-spots';

/**
 * Where the DCDB of each inverter that has one stands, and how a string's cables go on from it to the inverter.
 */

export interface DcdbAsk {
  readonly document: StudioDocument;
  readonly surfaces: CableSurfaces;
  readonly rules: WiringRules;
}

/** What finds its place before a DCDB does. */
type Others = Pick<WiringCables, 'stands' | 'combinerStands'>;

/** Nothing else hangs nearer to its sides. */
const CLEAR_M = 0.1;
/** The places beside an inverter are looked at in such steps, and no farther than this. */
const STEP_M = 0.2;
const FAR_M = 8;

/** Every other thing of the wiring that stands already. */
function standing(
  { boxes, models, batteries = [], meter }: StudioWiring,
  { stands: { boards, mains, company, meter: joined }, combinerStands }: Others,
): readonly Standing[] {
  const small = (place: WirePlace | null | undefined): readonly Standing[] =>
    place ? [{ at: place.at, wideM: SMALL_CASE.wideM }] : [];
  return [
    ...boxes.map(({ model, place }) => ({ at: place.at, wideM: sizeOfModel(models, model).wideM })),
    ...batteries.map((each) => ({ at: each.place.at, wideM: batterySizeOf(each).wideM })),
    ...[...boards, ...mains, ...company].flatMap(({ place }) => small(place)),
    ...[meter, joined].flatMap(small),
    ...combinerStands.flatMap(({ place }) =>
      place === null ? [] : [{ at: place.at, wideM: COMBINER_CASE.wideM }],
    ),
  ];
}

/** The places at both sides of an inverter, the nearest first, and of two as near the one on its right. */
function placesBeside({ place }: WiredBox, wideM: number, strings: number): readonly WirePlace[] {
  const reachM = Math.max(DCDB_GAP_M, cablesReachM(cablesOfStrings(strings)));
  const firstM = (wideM + SMALL_CASE.wideM) / 2 + reachM;
  return Array.from({ length: Math.ceil((FAR_M - firstM) / STEP_M) }, (_, i) => {
    const byM = firstM + i * STEP_M;
    return [-byM, byM].map((side): WirePlace => ({ ...besideOf(place, side), setBy: 'system' }));
  }).flat();
}

/**
 * Each DCDB with its place: where a person put it, else beside its inverter, on its right where that is free, else on
 * a stand near it; `null` where nothing near it is free. It is the last to find a place, so nothing else moves for it.
 */
export function dcdbStandsOf(
  { document, surfaces, rules }: DcdbAsk,
  wiring: StudioWiring,
  others: Others,
): readonly DcdbStand[] {
  const boxed = dcdbBoxesOf(document, wiring, rules);
  const mine = wiring.boxes.filter(({ id }) => boxed.has(id));
  if (mine.length === 0) return [];
  const own = mine.map(({ id }) => movedTo(wiring, surfaces, dcdbOf(id)));
  const small = ({ at }: WirePlace): Standing => ({ at, wideM: SMALL_CASE.wideM });
  const taken = [
    ...standing(wiring, others),
    ...own.flatMap((place) => (place ? [small(place)] : [])),
  ];
  // Looked up once: each roof may have thousands.
  const panelsOf = lowPanelsOf(document, SMALL_CASE);
  const isFree = (place: WirePlace) =>
    taken.every(
      ({ at, wideM }) => between(at, place.at) >= (wideM + SMALL_CASE.wideM) / 2 + CLEAR_M,
    ) &&
    onItsWall(surfaces, place) &&
    placeReadOf(document, surfaces, { place, size: SMALL_CASE }, [], panelsOf).refused === null;
  const onStand = freeStands({ document, surfaces }, SMALL_CASE, panelsOf);
  return mine.map((box, i): DcdbStand => {
    const moved = own[i];
    if (moved !== undefined) return { box: box.id, place: moved };
    const { wideM } = sizeOfModel(wiring.models, box.model);
    const place =
      placesBeside(box, wideM, stringCountOn(wiring, box.id)).find(isFree) ??
      onStand({ near: box.place.at, before: taken, withinM: FAR_M });
    if (place !== null) taken.push(small(place));
    return { box: box.id, place };
  });
}

/** A DCDB or an inverter with the point of the net under it. */
export interface CaseEnd {
  readonly place: WirePlace;
  readonly end: CableEnd;
}

/** This near on one wall, one roof or the ground, the cables go straight from one to the other. */
const STRAIGHT_M = 2.5;
/** In the DCDB a cable goes up so far, and leaves it so far beside where it came in. */
const INSIDE_M = { up: 0.1, aside: 0.1 } as const;

function onOne(surfaces: CableSurfaces, a: WirePlace, b: WirePlace): boolean {
  if (a.on !== b.on || between(a.at, b.at) > STRAIGHT_M) return false;
  if (a.on === 'ground' || b.on === 'ground') return true;
  if (a.on === 'roof' || b.on === 'roof') return a.roof === b.roof;
  const wall = wallOfPlace(surfaces, a)?.wall;
  return wall !== undefined && wall === wallOfPlace(surfaces, b)?.wall;
}

const toward = (from: GroundPoint, to: GroundPoint): GroundPoint => {
  const by = minus(to, from);
  return times(by, 1 / Math.max(CLEAR_M, Math.hypot(by.east, by.north)));
};

/** From in the DCDB down beside where the cables came in, along under the lower of the two, and up into the inverter. */
function straightOn({ into: a }: CableEnd, { into: b }: CableEnd, over: ModelPoint): CableWay {
  const bottom = a.pieces.at(-1)?.to ?? a.from;
  const up = a.pieces.at(-1)?.flat ?? over;
  const aside = times(toward(a.from, b.from), INSIDE_M.aside);
  const out = plus(bottom, aside);
  const topM = bottom.up + INSIDE_M.up;
  const underM = Math.min(a.from.up, b.from.up);
  const pieces = [
    { to: raised(bottom, topM), flat: up },
    { to: raised(out, topM), flat: up },
    { to: raised(out, underM), flat: up },
    { to: raised(b.from, underM), flat: over },
    { to: b.from, flat: up },
  ];
  return wayThen({ from: bottom, pieces }, b);
}

/** Where the strings of an inverter end, with the way on through its DCDB; `null`: nothing leads from one to the other. */
export function endThroughDcdb(
  net: CableNet,
  surfaces: CableSurfaces,
  dcdb: CaseEnd,
  box: CaseEnd,
): CableEnd | null {
  const { node, into } = dcdb.end;
  if (!onOne(surfaces, dcdb.place, box.place)) {
    const on = wayThrough(net, [dcdb.end, box.end], []);
    return on === null ? null : { node, into: wayThen(into, on) };
  }
  const { place } = box;
  const wall = place.on === 'wall' || place.on === 'inside' ? into.pieces.at(-1)?.flat : undefined;
  const floor =
    place.on === 'roof' ? surfaces.floors.find(({ id }) => id === place.roof) : undefined;
  const over = wall ?? floor?.normalAt(place.at) ?? UP;
  return { node, into: wayThen(into, straightOn(dcdb.end, box.end, over)) };
}
