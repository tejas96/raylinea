import type { WiringMarketFacts } from '../format/wiring-facts';
import { type CableSurfaces, dot, times } from './cable-surfaces';
import { COMPANY_CASES, type CompanyCase, type GridStands } from './cables';
import type { GroundPoint } from './ground';
import { between } from './roof-shape';
import {
  endsOnBox,
  type StudioWiring,
  type WiredBoard,
  type WiredBox,
  type WirePlace,
} from './wiring';
import { boardsOf } from './wiring-boards';
import { placeGone } from './wiring-box-place';
import { cablesOfBox, cablesReachM } from './wiring-lanes';
import { minus, plus } from './wiring-places';
import { BOARD_ROOM_M, SMALL_CASE, standSizeOf } from './wiring-stand-size';
import { wallOfPlace } from './wiring-wall-spots';

/**
 * Where the boards of the grid's side stand (`T-M05-006`). One AC board alone stands beside the meter.
 * With more, each stands beside the middle one of its boxes, and a main board beside the meter. The
 * power company's own meter and switch stand on the meter's other side. What a person moved stays
 * where they put it.
 */

const RADIANS = Math.PI / 180;
/** The middle of a board beside the meter is this far from the meter's. */
const BESIDE_METER_M = 0.55;
/** The least of a wall a board needs on each side of its middle. */
const HALF_BOARD_M = 0.2;

/** One metre to the left of a thing, as a person who stands before it sees it. */
export function leftOf(faceDeg: number): GroundPoint {
  const face = faceDeg * RADIANS;
  return { east: Math.cos(face), north: -Math.sin(face) };
}

/** A place `byM` metres beside another, on the same wall, roof or ground. */
const besideOf = (place: WirePlace, byM: number): WirePlace => ({
  ...place,
  at: plus(place.at, times(leftOf(place.faceDeg), byM)),
});

/** Whether a place on a wall has that wall behind it. */
function onItsWall(surfaces: CableSurfaces, place: WirePlace): boolean {
  if (place.on === 'ground' || place.on === 'roof') return true;
  const found = wallOfPlace(surfaces, place);
  if (found === null) return false;
  const { wall, alongM } = found;
  return alongM >= HALF_BOARD_M && alongM <= wall.lengthM - HALF_BOARD_M;
}

/** The first of some places that has its wall. */
const firstOn = (surfaces: CableSurfaces, places: readonly WirePlace[]): WirePlace | null =>
  places.find((place) => onItsWall(surfaces, place)) ?? places[0] ?? null;

/** Something that stands already, and how wide it is. */
interface InTheWay {
  readonly place: WirePlace;
  readonly wideM: number;
}

/** Every inverter with the cables that come down beside it: no small case hangs before them. */
const boxesInTheWay = ({ boxes, models, strings }: StudioWiring): readonly InTheWay[] =>
  boxes.map(({ id, model, place }) => {
    const spec = models.find((each) => each.id === model)?.spec;
    const mine = strings.filter(({ to }) => endsOnBox(to) && to.box === id).length;
    const { wideM } = spec === undefined ? SMALL_CASE : standSizeOf(spec);
    return { place, wideM: wideM + 2 * cablesReachM(cablesOfBox(mine)) };
  });

const clearOf =
  (taken: readonly InTheWay[], gapM: number) =>
  ({ at }: WirePlace): boolean =>
    taken.every(
      ({ place, wideM }) => between(place.at, at) >= (wideM + SMALL_CASE.wideM) / 2 + gapM,
    );

/** Beside the meter, on the side the inverters stand where there is room, or on its other side. */
function besideMeter(
  surfaces: CableSurfaces,
  meter: WirePlace,
  towards: GroundPoint,
  boxes: readonly InTheWay[],
): WirePlace | null {
  const left = dot(minus(towards, meter.at), leftOf(meter.faceDeg)) > 0;
  const byM = left ? BESIDE_METER_M : -BESIDE_METER_M;
  const places = [besideOf(meter, byM), besideOf(meter, -byM)];
  const clear = places.filter(clearOf(boxes, 0));
  // Before an inverter's cables it still has a wall behind it; past the corner of the house it has none.
  return clear.find((place) => onItsWall(surfaces, place)) ?? firstOn(surfaces, places);
}

/** Beside a box, clear of the free space it needs. */
function besideBox(
  { models }: StudioWiring,
  surfaces: CableSurfaces,
  box: WiredBox,
): WirePlace | null {
  const spec = models.find(({ id }) => id === box.model)?.spec;
  if (spec === undefined) return null;
  const { wideM, sideM } = standSizeOf(spec);
  const byM = (wideM + sideM + BOARD_ROOM_M) / 2;
  return firstOn(surfaces, [besideOf(box.place, byM), besideOf(box.place, -byM)]);
}

/** The nearest free place beside the meter for one more small case, the side away from the inverters first. */
function freeBeside(
  surfaces: CableSurfaces,
  meter: WirePlace,
  towards: GroundPoint,
  taken: readonly InTheWay[],
): WirePlace | null {
  const away = dot(minus(towards, meter.at), leftOf(meter.faceDeg)) > 0 ? -1 : 1;
  const clear = clearOf(taken, CASE_GAP_M);
  const places = Array.from({ length: CASE_TRIES }, (_, i) =>
    [away, -away].map((side) => besideOf(meter, side * (i + 1) * CASE_STEP_M)),
  ).flat();
  return places.find((place) => clear(place) && onItsWall(surfaces, place)) ?? null;
}
const CASE_GAP_M = 0.1;
const CASE_STEP_M = 0.42;
const CASE_TRIES = 12;

/** The cases the power company asks for, each where a person put it or beside where solar joins. */
function companyStands(
  wiring: StudioWiring,
  surfaces: CableSurfaces,
  { boards, main, meter }: Omit<GridStands, 'company'>,
  asked: readonly CompanyCase[],
): GridStands['company'] {
  const [first] = wiring.boxes;
  if (meter === null || first === undefined) return [];
  const small = (place: WirePlace): InTheWay => ({ place, wideM: SMALL_CASE.wideM });
  const taken = [
    ...boxesInTheWay(wiring),
    ...[...boards, main, meter].flatMap((place) => (place === null ? [] : [small(place)])),
  ];
  return asked.flatMap((kind) => {
    const place =
      movedTo(wiring, surfaces, kind, undefined) ??
      freeBeside(surfaces, meter, first.place.at, taken);
    if (place === null) return [];
    taken.push(small(place));
    return [{ kind, place }];
  });
}

/**
 * The cases the power company of a market asks for, and a controller where solar power may not go out
 * freely: the company lets only some of it out, or a generator stands on the site.
 */
export function companyCasesOf(
  { powerCompany }: WiringMarketFacts,
  { exportKw, diesel }: Pick<StudioWiring, 'exportKw' | 'diesel'>,
): readonly CompanyCase[] {
  const asked: Readonly<Record<CompanyCase, boolean>> = {
    solar_meter: powerCompany.solarMeter,
    lock_switch: powerCompany.lockSwitch,
    controller: exportKw !== undefined || diesel === true,
  };
  return COMPANY_CASES.filter((kind) => asked[kind]);
}

/** Where a person put a board, if they moved it: one whose wall or roof is gone is the studio's again. */
function movedTo(
  { boards }: StudioWiring,
  surfaces: CableSurfaces,
  kind: WiredBoard['kind'],
  first: WiredBox | undefined,
): WirePlace | undefined {
  const own = boards?.find(
    (board) => board.kind === kind && (kind !== 'ac' || board.boxes[0] === first?.id),
  );
  return own === undefined || placeGone(surfaces, own.place) ? undefined : own.place;
}

/** Every board of the grid's side, and the place where the solar power joins the house while it is there. */
export function gridStandsOf(
  wiring: StudioWiring,
  surfaces: CableSurfaces,
  asked: readonly CompanyCase[],
): GridStands {
  const told = wiring.grid === 'none' ? null : (wiring.joins ?? wiring.meter ?? null);
  const meter = told === null || placeGone(surfaces, told) ? null : told;
  const groups = boardsOf(wiring.boxes);
  const [first] = wiring.boxes;
  if (first === undefined) return { boards: [], main: null, company: [], meter };
  const nearMeter =
    meter === null ? null : besideMeter(surfaces, meter, first.place.at, boxesInTheWay(wiring));
  const alone = groups.length === 1 && nearMeter !== null;
  const boards = groups.flatMap((boxes) => {
    const middle = boxes[Math.floor((boxes.length - 1) / 2)] ?? first;
    const own = alone ? nearMeter : besideBox(wiring, surfaces, middle);
    return movedTo(wiring, surfaces, 'ac', boxes[0]) ?? own ?? middle.place;
  });
  const main =
    groups.length > 1 ? (movedTo(wiring, surfaces, 'main', undefined) ?? nearMeter) : null;
  const stands = { boards, main, meter };
  return { ...stands, company: companyStands(wiring, surfaces, stands, asked) };
}
