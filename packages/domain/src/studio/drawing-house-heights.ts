import type { StudioDocument } from './document';
import { roofHeights } from './drawing-heights';
import { linesWithin, sizeWithin } from './drawing-letters';
import type { SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, wordsAmid } from './drawing-pen';
import type { PlanAsk } from './drawing-plan';
import { floorUpOf, thingHeights } from './drawing-side';
import { type Thing, thingsOf } from './drawing-things';
import type { DrawingWords } from './drawing-words';
import type { GroundPoint } from './ground';
import { numbersSaid } from './numbers-said';
import { type RodStands, rodsOf } from './panels-safety';
import { rowCornersUp } from './rod-stand';
import { belongsTo, roofKindOf, roofPlaceOf } from './roof-kind';
import { roofNameOf } from './roof-names';

/** How high a house stands with all that is on it, as each sheet that shows it from the side writes it. */

/** A height that a side view writes. */
export interface HeightSaid {
  readonly says: string;
  readonly upM: number;
  /** An LA's own top. */
  readonly la: boolean;
}
type High = Omit<HeightSaid, 'la'>;
interface RoofHigh extends High {
  /** Its place in the design. */
  readonly index: number;
}

/** An LA as it stands in the model. */
export interface RodUp extends RodStands {
  readonly says: string;
  readonly footM: number;
  readonly topM: number;
}

export interface HouseHeights {
  readonly rods: readonly RodUp[];
  /** All that stands on the roofs but the LAs. */
  readonly things: readonly Thing[];
  /** The roofs that are a part of another one, such as a stair room. */
  readonly parts: readonly RoofHigh[];
  readonly panels: readonly High[];
  readonly roofs: readonly RoofHigh[];
  /** What a side view writes of all these, the highest first. */
  readonly listed: readonly HeightSaid[];
  /** So many heights of roofs it has no room for. */
  readonly left: number;
}

const SAME_M = 0.005;
const ROOFS_MAX = 8;
const PARTS_MAX = 4;
/** Of LAs with more heights than this a side view says the highest and the lowest. */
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

/** The name of a roof; nothing for one that has none. */
export const roofNamed = (document: StudioDocument, index: number, words: DrawingWords): string => {
  const name = roofNameOf(document, index);
  return name === null ? '' : words.roof(name);
};

/** Longer than this two names have no room beside a height. */
const NAMES_LETTERS = 16;

/** Each height once, the highest first, with the names of all that stand at it. */
function heightsOnce(all: readonly High[], words: DrawingWords): readonly HeightSaid[] {
  const once: { upM: number; names: Set<string> }[] = [];
  for (const { upM, says } of [...all].sort((a, b) => b.upM - a.upM)) {
    const last = once.at(-1);
    if (last !== undefined && last.upM - upM <= SAME_M) last.names.add(says);
    else once.push({ upM, names: new Set([says]) });
  }
  return once.map(({ upM, names }) => {
    // A roof may have no name.
    const [first = '', ...others] = [...names].filter(Boolean);
    const all = [first, ...others].join(', ');
    const short = others.length === 0 || all.length <= NAMES_LETTERS;
    return { upM, says: short ? all : words.andMore(first, others.length), la: false };
  });
}

/** So many of some heights as a side view has room for: the lowest is always one of them. */
const roomFor = (all: readonly HeightSaid[], most: number): readonly HeightSaid[] =>
  all.length <= most ? all : [...all.slice(0, most - 1), ...all.slice(-1)];

/** The heights of the LAs, those of one height as one. */
function rodHeights(rods: readonly RodUp[], words: DrawingWords): readonly HeightSaid[] {
  const by = new Map<string, RodUp[]>();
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

/** How high some things stand, each by its name. */
export const thingsHigh = (plan: PlanAsk, things: readonly Thing[]): readonly High[] =>
  things.map((thing) => ({ says: thing.says, upM: thingHeights(plan, thing)[1] }));

/**
 * What a view shows of a design: some of its roofs, and of those what is not behind the person who looks; an LA
 * is there wherever it stands.
 */
interface HouseShown {
  readonly roofs: ReadonlySet<number>;
  readonly sees: (ring: readonly GroundPoint[]) => boolean;
}

/** The heights of a design, or of what a view shows of its roofs and all that stands on them. */
export function houseHeights(
  plan: PlanAsk,
  words: DrawingWords,
  shown: HouseShown | null = null,
): HouseHeights {
  const { document, scene, tables } = plan;
  const has = (roof: number) => shown === null || shown.roofs.has(roof);
  const sees = (ring: readonly GroundPoint[]) => shown === null || shown.sees(ring);
  const stands = (on: string | null) =>
    shown === null || has(roofPlaceOf(document, on ?? undefined));
  const found = rodsOf(document);
  const ids = new Set(found.map(({ id }) => id));
  const rods = found
    .filter(({ on }) => stands(on))
    .map((rod): RodUp => {
      const footM = floorUpOf(plan, rod.on, rod.at);
      return { ...rod, says: rodsSaid([rod], words), footM, topM: footM + rod.highM };
    });
  const things = thingsOf(document, words).filter(
    ({ id, on, ring }) => !ids.has(id) && on !== null && stands(on) && sees(ring),
  );
  const named = document.roofs.flatMap((roof, i) => {
    const heights = roofHeights(scene, i);
    if (heights === null || roofKindOf(roof) === 'hole') return [];
    if (!has(i) || !sees(roof.corners)) return [];
    const part = belongsTo(document, roof) !== null;
    return [{ index: i, says: roofNamed(document, i, words), upM: heights.topM, part }];
  });
  let panelsM = Number.NEGATIVE_INFINITY;
  for (const { row, roof, ring } of tables)
    if (has(roof) && sees(ring))
      for (const { up } of rowCornersUp(document, scene, roof, row) ?? [])
        panelsM = Math.max(panelsM, up);
  const { lightning } = words.electric.build;
  const parts = named.filter(({ part }) => part);
  const roofs = named.filter(({ part }) => !part);
  const panels = Number.isFinite(panelsM) ? [{ says: lightning.panels, upM: panelsM }] : [];
  const [partHeights, roofHeightsOnce] = [heightsOnce(parts, words), heightsOnce(roofs, words)];
  const [partsSaid, roofsSaid] = [
    roomFor(partHeights, PARTS_MAX),
    roomFor(roofHeightsOnce, ROOFS_MAX),
  ];
  return {
    ...{ rods, things, parts, panels, roofs },
    listed: [
      ...rodHeights(rods, words),
      ...heightsOnce(thingsHigh(plan, things), words).slice(0, 1),
      ...partsSaid,
      ...heightsOnce(panels, words),
      ...roofsSaid,
      { says: lightning.ground, upM: 0, la: false },
    ].sort((a, b) => b.upM - a.upM),
    left: partHeights.length - partsSaid.length + roofHeightsOnce.length - roofsSaid.length,
  };
}

const SAY = 3.2;
const LINE = 4.6;

/** Where the heights stand: from `x` on, so wide with their lines, each at its own height on the paper. */
interface HeightsPlace {
  readonly x: number;
  readonly y: (upM: number) => number;
  readonly wide: number;
}

/** From the start of a height's line to its words. */
const SAY_X = 10;

/** The heights at the right of a side view, none on another. */
export function heightsDrawn(
  heights: readonly HeightSaid[],
  { x, y, wide }: HeightsPlace,
  { length }: DrawingWords,
): readonly SheetMark[] {
  // From the ground up: each keeps its own height, or stands over the one under it.
  let last = Number.POSITIVE_INFINITY;
  const spots = [...heights].reverse().map(({ upM, says, la }) => {
    const lines = linesWithin(`${length(upM)} ${says}`, SAY, wide - SAY_X);
    const at = Math.min(y(upM), last - LINE * lines.length);
    last = at;
    return { upM, lines, la, at };
  });
  return marksOf('size', [
    linesDrawn(
      'size',
      0.15,
      spots.map(({ upM, at }): readonly Spot[] => [
        [x, y(upM)],
        [x + 3, y(upM)],
        [x + 7, at],
        [x + 9, at],
      ]),
    ),
    ...spots.flatMap(({ lines, la, at }) =>
      lines.map((text, i) =>
        wordsAmid(text, [x + SAY_X, at + LINE * i], sizeWithin(text, SAY, wide - SAY_X), {
          from: 'start',
          ...(la ? { bold: true } : {}),
          ink: 'size',
        }),
      ),
    ),
  ]);
}
