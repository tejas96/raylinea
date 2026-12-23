import type { WiringMarketFacts } from '../format/wiring-facts';
import { type CableSurfaces, dot, times } from './cable-surfaces';
import { COMPANY_CASES, type CompanyCase, type GridStands } from './cables';
import type { StudioDocument } from './document';
import { type GroundPoint, meanOf } from './ground';
import { between } from './roof-shape';
import {
  endsOnBox,
  type StudioWiring,
  type WiredBoard,
  type WiredBox,
  type WiredString,
  type WirePlace,
} from './wiring';
import { batteryAt, batterySizeOf } from './wiring-battery';
import { boardName } from './wiring-boards';
import { placeGone } from './wiring-box-place';
import type { BoxId, SourceId } from './wiring-ids';
import { cablesOfBox, cablesReachM } from './wiring-lanes';
import { minus, plus } from './wiring-places';
import { panelsOfRuns } from './wiring-runs';
import { wiringSiteOf } from './wiring-site';
import { type AcBoard, acBoardsOf, mainBoardsOf } from './wiring-sources';
import { BOARD_ROOM_M, SMALL_CASE, type StandSize, standSizeOf } from './wiring-stand-size';
import { freeStands, type StandsOn } from './wiring-stands-free';
import { wallOfPlace } from './wiring-wall-spots';

/**
 * Where the boards of the grid's side stand (`T-M05-006`). One AC board alone stands beside the meter.
 * With more, each stands beside the middle one of its boxes, and a main board beside the meter; on a site
 * past one transformer each main board stands beside its own inverters. The power company's own meter and
 * switch stand on the meter's other side. What a person moved stays where they put it.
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

const small = (place: WirePlace): InTheWay => ({ place, wideM: SMALL_CASE.wideM });

const sizeOf = ({ models }: Pick<StudioWiring, 'models'>, { model }: WiredBox): StandSize => {
  const spec = models.find(({ id }) => id === model)?.spec;
  return spec === undefined ? SMALL_CASE : standSizeOf(spec);
};

/** Each inverter, with what its cables take beside it, and each battery. */
function casesOf(wiring: StudioWiring, cablesM: (box: BoxId) => number): readonly InTheWay[] {
  return [
    ...wiring.boxes.map(
      (box): InTheWay => ({
        place: box.place,
        wideM: sizeOf(wiring, box).wideM + cablesM(box.id),
      }),
    ),
    ...(wiring.batteries ?? []).map(
      (battery): InTheWay => ({ place: battery.place, wideM: batterySizeOf(battery).wideM }),
    ),
  ];
}

/** What stands along the walls: each inverter with the cables that come down beside it, and each battery. */
function inTheWay(wiring: StudioWiring): readonly InTheWay[] {
  const onBox = new Map<BoxId, number>();
  for (const { to } of wiring.strings) {
    if (endsOnBox(to)) onBox.set(to.box, (onBox.get(to.box) ?? 0) + 1);
  }
  return casesOf(wiring, (box) => 2 * cablesReachM(cablesOfBox(onBox.get(box) ?? 0)));
}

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

/**
 * Beside a box, clear of the free space it needs. In a row that left no room for a board, as one with no meter
 * near it, the board stands at the nearest free place along the wall.
 */
function besideBox(
  wiring: StudioWiring,
  surfaces: CableSurfaces,
  box: WiredBox,
  taken: readonly InTheWay[],
): WirePlace | null {
  const { wideM, sideM } = sizeOf(wiring, box);
  const byM = (wideM + sideM + BOARD_ROOM_M) / 2;
  const places = [besideOf(box.place, byM), besideOf(box.place, -byM)];
  const clear = clearOf(
    casesOf(wiring, () => 0).filter(({ place }) => place !== box.place),
    0,
  );
  return (
    places.find((place) => clear(place) && onItsWall(surfaces, place)) ??
    freeBeside(surfaces, box.place, box.place.at, taken) ??
    firstOn(surfaces, places)
  );
}

/** The nearest free place beside the meter, or a box, for one more small case: away from the inverters first. */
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

/** The cases beside where solar joins, each where a person put it or at the nearest free place. */
function companyStands(
  wiring: StudioWiring,
  surfaces: CableSurfaces,
  { boards, mains, meter }: Omit<GridStands, 'company'>,
  towards: GroundPoint,
  asked: readonly CompanyCase[],
): GridStands['company'] {
  if (meter === null) return [];
  const cases = [...[...boards, ...mains].map(({ place }) => place), meter];
  const taken = [...inTheWay(wiring), ...cases.flatMap((place) => (place ? [small(place)] : []))];
  return asked.flatMap((kind) => {
    const place =
      movedTo(wiring, surfaces, { kind, boxes: [] }) ?? freeBeside(surfaces, meter, towards, taken);
    if (place === null) return [];
    taken.push(small(place));
    return [{ kind, place }];
  });
}

/**
 * The cases the power company of a market asks for; the switch that cuts the house off the street in a
 * power cut, where a battery on the AC side has none inside; and a controller where solar power may not go
 * out freely: the company lets only some of it out, or a generator stands on the site.
 */
function companyCasesOf(
  { powerCompany }: WiringMarketFacts,
  wiring: Pick<StudioWiring, 'exportKw' | 'diesel' | 'batteries'>,
): readonly CompanyCase[] {
  const asked: Readonly<Record<CompanyCase, boolean>> = {
    solar_meter: powerCompany.solarMeter,
    lock_switch: powerCompany.lockSwitch,
    backup: batteryAt(wiring, 'ac')?.spec.backupSwitch === 'separate',
    controller: wiring.exportKw !== undefined || wiring.diesel === true,
  };
  return COMPANY_CASES.filter((kind) => asked[kind]);
}

/** Where a person put a board, if they moved it: one whose wall or roof is gone is the studio's again. */
function movedTo(
  { boards }: StudioWiring,
  surfaces: CableSurfaces,
  board: Omit<WiredBoard, 'place'>,
): WirePlace | undefined {
  const name = boardName(board);
  const own = boards?.find((each) => boardName(each) === name);
  return own === undefined || placeGone(surfaces, own.place) ? undefined : own.place;
}

/**
 * Where a board of small inverters only stands: at the edge nearest to where its lines start, as the
 * combiners of a central inverter do.
 */
function linesStand(ask: StandsOn, { strings }: StudioWiring, taken: readonly InTheWay[]) {
  const { spot } = wiringSiteOf(ask.document);
  const free = freeStands(ask, SMALL_CASE);
  const byId = new Map<SourceId, WiredString>(strings.map((string) => [string.id, string]));
  return (from: readonly SourceId[]): WirePlace | null => {
    const starts = from.flatMap((id) => {
      const [first] = panelsOfRuns(byId.get(id)?.runs ?? []);
      return first === undefined ? [] : [spot(first)];
    });
    const before = taken.map(({ place, wideM }) => ({ at: place.at, wideM }));
    return free({ near: meanOf(starts), before });
  };
}

/** Every board of the grid's side, and the place where the solar power joins the house while it is there. */
export function gridStandsOf(
  document: StudioDocument,
  wiring: StudioWiring,
  surfaces: CableSurfaces,
  facts: WiringMarketFacts,
): GridStands {
  const told = wiring.grid === 'none' ? null : (wiring.joins ?? wiring.meter ?? null);
  const meter = told === null || placeGone(surfaces, told) ? null : told;
  const list = acBoardsOf(wiring, facts.supply);
  const [first] = wiring.boxes;
  const towards = first?.place.at ?? meter?.at;
  if (list.length === 0 || towards === undefined) {
    return { boards: [], mains: [], company: [], meter };
  }
  const taken: InTheWay[] = [...inTheWay(wiring)];
  const nearMeter = meter === null ? null : besideMeter(surfaces, meter, towards, taken);
  // Every place a person gave a board is taken before the studio stands the others.
  const moved = list.map(({ board }) => movedTo(wiring, surfaces, board));
  taken.push(...moved.flatMap((place) => (place === undefined ? [] : [small(place)])));
  const byLines = linesStand({ document, surfaces }, wiring, taken);
  const ownOf = ({ board: { boxes }, from }: AcBoard): WirePlace | null => {
    if (list.length === 1 && nearMeter !== null) return nearMeter;
    const middle = wiring.boxes.find(({ id }) => id === boxes[Math.floor((boxes.length - 1) / 2)]);
    if (middle !== undefined) return besideBox(wiring, surfaces, middle, taken) ?? middle.place;
    return byLines(from);
  };
  const places = list.map((each, i) => {
    if (moved[i] !== undefined) return moved[i];
    const place = ownOf(each);
    if (place !== null) taken.push(small(place));
    return place;
  });
  const boards = list.map((each, i) => ({ ...each, place: places[i] ?? null }));
  const groups = mainBoardsOf(list);
  const mains = groups.map((board, nth) => {
    const own = movedTo(wiring, surfaces, board);
    if (own !== undefined) return { board, place: own };
    if (groups.length === 1 && nearMeter !== null) return { board, place: nearMeter };
    const mine = boards.filter(({ main }) => main === nth);
    const beside = mine[Math.floor((mine.length - 1) / 2)]?.place ?? null;
    const near = beside && freeBeside(surfaces, beside, towards, taken);
    return { board, place: near ?? beside };
  });
  const stands = { boards, mains, meter };
  const asked = companyCasesOf(facts, wiring);
  return { ...stands, company: companyStands(wiring, surfaces, stands, towards, asked) };
}
