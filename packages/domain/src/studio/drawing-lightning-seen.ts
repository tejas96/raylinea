import type { StudioDocument } from './document';
import type { BuildAsk } from './drawing-boxes';
import { roofHeights } from './drawing-heights';
import { numbersSaid } from './drawing-plan';
import { floorUpOf, thingHeights } from './drawing-side';
import { type Thing, thingsOf } from './drawing-things';
import { placeKey } from './drawing-ways';
import type { DrawingWords } from './drawing-words';
import type { GroundPoint } from './ground';
import { type RodStands, rodsOf } from './panels-safety';
import { rowCornersUp } from './rod-stand';
import { belongsTo, roofKindOf } from './roof-kind';
import { roofNameOf } from './roof-names';
import type { ModelPoint } from './roof-scene';

/** What the LA drawing shows: each LA with its heights and its strips, and what is higher than it. */

/** An LA as it stands in the model. */
export interface RodSeen extends RodStands {
  readonly says: string;
  readonly footM: number;
  readonly topM: number;
  /** The name of its roof; `null` on the ground. */
  readonly roof: string | null;
  /** How many ways its strips have to the pit: two strips in one trench are one way. */
  readonly ways: number;
}

/** A height that the side view writes. */
export interface HeightSaid {
  readonly says: string;
  readonly upM: number;
  /** An LA's own top. */
  readonly la: boolean;
}

export interface LightningSeen {
  readonly rods: readonly RodSeen[];
  readonly ways: readonly (readonly ModelPoint[])[];
  readonly pits: readonly GroundPoint[];
  /** The number of the pit that the strips go to; `null` with none. */
  readonly pit: number | null;
  /** All that stands on the roofs but the LAs. */
  readonly things: readonly Thing[];
  readonly heights: readonly HeightSaid[];
  /** What stands higher than every LA, the highest first: also what no picture here shows, such as a tree. */
  readonly over: readonly string[];
}

/** A strip begins this near its LA. */
const AT_M = 0.5;
const SAME_M = 0.005;
const ROOFS_MAX = 5;
const PARTS_MAX = 3;
/** Of LAs with more heights than this the side view says the highest and the lowest: the list says each. */
const LA_HEIGHTS = 5;
/** Longer than this their numbers have no room beside a height. */
const LA_LETTERS = 16;

/** Some LAs by their numbers. */
export function rodsSaid(
  rods: readonly Pick<RodStands, 'nth'>[],
  { electric }: Pick<DrawingWords, 'electric'>,
): string {
  const nths = rods.flatMap(({ nth }) => nth ?? []);
  return electric.build.lightning.la(nths.length === 0 ? null : numbersSaid(nths));
}

const roofNamed = (document: StudioDocument, index: number, words: DrawingWords) => {
  const name = roofNameOf(document, index);
  return name === null ? '' : words.roof(name);
};

/** The highest first, and one name for all that stand at one height. */
function highest(all: readonly Omit<HeightSaid, 'la'>[], most: number): readonly HeightSaid[] {
  const sorted = [...all].sort((a, b) => b.upM - a.upM);
  return sorted
    .filter(({ upM }, i) => i === 0 || (sorted[i - 1]?.upM ?? 0) - upM > SAME_M)
    .slice(0, most)
    .map((height) => ({ ...height, la: false }));
}

/** The heights of a house with its panels. */
interface Heights {
  /** The roofs that are a part of another one, such as a stair room. */
  readonly parts: readonly Omit<HeightSaid, 'la'>[];
  readonly panels: readonly Omit<HeightSaid, 'la'>[];
  readonly roofs: readonly Omit<HeightSaid, 'la'>[];
}

function heightsOf({ plan }: Pick<BuildAsk, 'plan'>, words: DrawingWords): Heights {
  const { document, scene, tables } = plan;
  const roofs = document.roofs.flatMap((roof, i) => {
    const heights = roofHeights(scene, i);
    if (heights === null || roofKindOf(roof) === 'hole') return [];
    const part = belongsTo(document, roof) !== null;
    return [{ says: roofNamed(document, i, words), upM: heights.topM, part }];
  });
  let panelsM = Number.NEGATIVE_INFINITY;
  for (const { row, roof } of tables)
    for (const { up } of rowCornersUp(document, scene, roof, row) ?? [])
      panelsM = Math.max(panelsM, up);
  return {
    parts: roofs.filter(({ part }) => part),
    panels: Number.isFinite(panelsM)
      ? [{ says: words.electric.build.lightning.panels, upM: panelsM }]
      : [],
    roofs: roofs.filter(({ part }) => !part),
  };
}

/** The heights of the LAs, those of one height as one. */
function rodHeights(rods: readonly RodSeen[], words: DrawingWords): readonly HeightSaid[] {
  const by = new Map<string, RodSeen[]>();
  for (const rod of rods)
    by.set(rod.topM.toFixed(2), [...(by.get(rod.topM.toFixed(2)) ?? []), rod]);
  const all = [...by.values()]
    .map((mine): HeightSaid => {
      const says = rodsSaid(mine, words);
      const many = words.electric.build.lightning.las(mine.length);
      return { says: says.length > LA_LETTERS ? many : says, upM: mine[0]?.topM ?? 0, la: true };
    })
    .sort((a, b) => b.upM - a.upM);
  return all.length > LA_HEIGHTS ? [...all.slice(0, 1), ...all.slice(-1)] : all;
}

const wayKey = (way: readonly ModelPoint[]): string => way.map(placeKey).join(' ');

/** All that the LA drawing shows; `null`: the design has no LA. */
export function lightningSeen(ask: BuildAsk, words: DrawingWords): LightningSeen | null {
  const { plan, places, wired } = ask;
  const { document } = plan;
  const found = rodsOf(document);
  if (found.length === 0) return null;
  const { wires, pits } = wired.cables.earth;
  const ways = wires.flatMap(({ part, way }) => (part === 'lightning' ? [places.pathOf(way)] : []));
  const starts =
    ({ at }: RodStands) =>
    (path: readonly ModelPoint[]) =>
      [path[0], path.at(-1)].some(
        (end) => end && Math.hypot(end.east - at.east, end.north - at.north) < AT_M,
      );
  const rods = found.map((rod): RodSeen => {
    const roof = document.roofs.findIndex(({ id }) => id === rod.on);
    const footM = floorUpOf(plan, rod.on, rod.at);
    return {
      ...{ ...rod, says: rodsSaid([rod], words), footM, topM: footM + rod.highM },
      ...{ roof: roof === -1 ? null : roofNamed(document, roof, words) },
      ways: new Set(ways.filter(starts(rod)).map(wayKey)).size,
    };
  });
  const ids = new Set(found.map(({ id }) => id));
  const all = thingsOf(document, words).filter(({ id }) => !ids.has(id));
  const things = all.filter(({ on }) => on !== null);
  const topM = Math.max(...rods.map((rod) => rod.topM));
  const { parts, panels, roofs } = heightsOf(ask, words);
  const high = (of: readonly Thing[]) =>
    of.map((thing) => ({ says: thing.says, upM: thingHeights(plan, thing)[1] }));
  const pit = pits.findIndex(({ of }) => of === 'lightning');
  return {
    ...{ rods, ways, things },
    pits: pits.map(({ at }) => places.placeOf({ ...at, up: 0 })),
    pit: pits.length === 0 ? null : Math.max(0, pit) + 1,
    heights: [
      ...rodHeights(rods, words),
      ...highest(high(things), 1),
      ...highest(parts, PARTS_MAX),
      ...highest(panels, 1),
      ...highest(roofs, ROOFS_MAX),
      { says: words.electric.build.lightning.ground, upM: 0, la: false },
    ].sort((a, b) => b.upM - a.upM),
    over: [...high(all), ...parts, ...panels, ...roofs]
      .filter(({ upM }) => upM > topM + SAME_M)
      .sort((a, b) => b.upM - a.upM)
      .map(({ says }) => says),
  };
}
