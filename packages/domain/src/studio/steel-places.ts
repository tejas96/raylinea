import { type GroundPoint, savedPoint } from './ground';
import { type PanelsMove, turned } from './panel-places';
import type { PanelRow } from './panels';
import type { SteelBarsAt, SteelFloor, SteelPergola, SteelWalk, StudioSteel } from './steel';

/**
 * The places a design's steel holds, in one walk: only floors, walkways and pergolas
 * hold places, and every point of them goes through its roof's own move, as the panels' do
 * (`panel-places.ts`). A length measured on the picture (a walkway's joins along it, a sheet roof's
 * bars from their edge) grows with the roof when a first true length sizes it. A row's leg lines are
 * metres along the row, never places, so they ride with the row itself. A field with a new place is
 * added here once, and no caller leaves it behind; a key this release does not know rides as it was.
 */

/** The rows a pergola stands over, by id, and the roof each stands on. */
export type RowsOn = readonly Pick<PanelRow, 'id' | 'on'>[];

const lines = (marks: readonly (readonly GroundPoint[])[], place: PanelsMove['place']) =>
  marks.map((line) => line.map(place));

const CM = 100;
const toCm = (value: number) => Math.round(value * CM) / CM;
/** A length measured on the roof, grown as the roof grew, kept to the centimetre the save keeps. */
const grown = (metres: number, lengthBy: number | undefined) =>
  lengthBy === undefined || lengthBy === 1 ? metres : toCm(metres * lengthBy);

/** A sheet roof's bars: where the first stands and those a person pulled grow with the roof. */
const barsGrown = (bars: SteelBarsAt, lengthBy: number | undefined): SteelBarsAt =>
  lengthBy === undefined || lengthBy === 1
    ? bars
    : {
        ...bars,
        from: grown(bars.from, lengthBy),
        ...(bars.at === undefined ? {} : { at: bars.at.map((at) => grown(at, lengthBy)) }),
      };

/** A floor with its places moved, its two ways turned and its measured bars grown. */
function floorPlaced(floor: SteelFloor, { place, turnDeg, lengthBy }: PanelsMove): SteelFloor {
  const { side, drains, joints, ends, start, lapAt, ribAt, beams, fallTo, fragile } = floor;
  const { lowBars, rafters } = floor;
  return {
    ...floor,
    ...(side === undefined ? {} : { side: place(side) }),
    ...(drains === undefined ? {} : { drains: drains.map(place) }),
    ...(joints === undefined ? {} : { joints: lines(joints, place) }),
    ...(ends === undefined ? {} : { ends: lines(ends, place) }),
    ...(start === undefined
      ? {}
      : { start: start.map((one) => ({ ...one, at: place(one.at), toward: place(one.toward) })) }),
    ...(lapAt === undefined ? {} : { lapAt: place(lapAt) }),
    ...(ribAt === undefined ? {} : { ribAt: place(ribAt) }),
    ...(beams === undefined
      ? {}
      : { beams: { ...beams, from: place(beams.from), deg: turned(beams.deg, turnDeg) } }),
    ...(fallTo === undefined || fallTo === 'drains'
      ? {}
      : { fallTo: { ...fallTo, deg: turned(fallTo.deg, turnDeg) } }),
    ...(fragile === undefined ? {} : { fragile: lines(fragile, place) }),
    ...(lowBars === undefined ? {} : { lowBars: barsGrown(lowBars, lengthBy) }),
    ...(rafters === undefined ? {} : { rafters: barsGrown(rafters, lengthBy) }),
  };
}

/** A walkway with its line and its way up moved, and its joins along the line grown with it. */
const walkPlaced = (walk: SteelWalk, { place, lengthBy }: PanelsMove): SteelWalk => ({
  ...walk,
  line: walk.line.map(place),
  ...(walk.up === undefined ? {} : { up: { ...walk.up, at: place(walk.up.at) } }),
  ...(walk.joins === undefined
    ? {}
    : { joins: walk.joins.map((join) => ({ ...join, at: grown(join.at, lengthBy) })) }),
});

/** A pergola with the posts a person moved, moved. */
const pergolaPlaced = (pergola: SteelPergola, { place }: PanelsMove): SteelPergola =>
  pergola.posts === undefined
    ? pergola
    : { ...pergola, posts: pergola.posts.map((post) => ({ ...post, at: place(post.at) })) };

/** The steel with each place moved as `moveOf` says of its roof, `undefined` for a pergola with none. */
function steelWalked(
  steel: StudioSteel,
  rows: RowsOn,
  moveOf: (roofId: string | undefined) => PanelsMove | undefined,
): StudioSteel {
  const roofOf = new Map(rows.map((row) => [row.id, row.on]));
  const through = <Item>(
    items: readonly Item[],
    roof: (item: Item) => string | undefined,
    placed: (item: Item, move: PanelsMove) => Item,
  ): readonly Item[] =>
    items.map((item) => {
      const move = moveOf(roof(item));
      return move === undefined ? item : placed(item, move);
    });
  const onRoof = (item: { readonly on: string }) => item.on;
  // A pergola goes with the roof of the first of its rows that stands.
  const pergolaRoof = (pergola: SteelPergola) =>
    pergola.rows.map((row) => roofOf.get(row)).find((on) => on !== undefined);
  return {
    ...steel,
    floors: through(steel.floors, onRoof, floorPlaced),
    walks: through(steel.walks, onRoof, walkPlaced),
    ...(steel.pergolas === undefined
      ? {}
      : { pergolas: through(steel.pergolas, pergolaRoof, pergolaPlaced) }),
  };
}

/**
 * The steel with each place moved as `moveOn` says of its roof; one on a roof it says nothing of
 * stays, the very same.
 */
export const steelPlaced = (
  steel: StudioSteel,
  rows: RowsOn,
  moveOn: (roofId: string) => PanelsMove | undefined,
): StudioSteel => steelWalked(steel, rows, (on) => (on === undefined ? undefined : moveOn(on)));

/** Every point the steel keeps, read off the one walk above. */
export function steelPoints(steel: StudioSteel, rows: RowsOn): readonly GroundPoint[] {
  const points: GroundPoint[] = [];
  const keep = (point: GroundPoint) => {
    points.push(point);
    return point;
  };
  steelWalked(steel, rows, () => ({ place: keep, turnDeg: 0 }));
  return points;
}

/** The steel as the save keeps it: places to the centimetre (E032), a way to a hundredth of a degree. */
export function steelToCentimetre(steel: StudioSteel, rows: RowsOn): StudioSteel {
  const kept = steelWalked(steel, rows, () => ({ place: savedPoint, turnDeg: 0 }));
  return {
    ...kept,
    floors: kept.floors.map((floor) => {
      const { beams, fallTo } = floor;
      return {
        ...floor,
        ...(beams === undefined ? {} : { beams: { ...beams, deg: toCm(beams.deg) } }),
        ...(fallTo === undefined || fallTo === 'drains'
          ? {}
          : { fallTo: { ...fallTo, deg: toCm(fallTo.deg) } }),
      };
    }),
  };
}
