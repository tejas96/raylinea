import { MM_PER_M } from '../format/measurement';
import type { StudioDocument } from './document';
import { type HouseHeights, houseHeights } from './drawing-house-heights';
import type { SteelAsked } from './drawing-loads-seen';
import type { PlanAsk } from './drawing-plan';
import { breaksIn, type HouseBreak } from './drawing-section-break';
import {
  cutOf,
  type HouseCut,
  houseCut,
  onRoofs,
  type SectionCut,
  spansIn,
} from './drawing-section-cut';
import { type TableCut, tablesCut } from './drawing-section-tables';
import { fromSide, type SidePart, sideParts } from './drawing-side';
import { linesOf } from './drawing-size-lines';
import { type Across, type Extent, extentOf } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { standsOn } from './roof-kind';
import { floorOn } from './steel-card';

/** What the section of one building shows: the house where it is cut, its tables there, and what stands behind. */

/** The lengths on one roof along the cut, from one end of it to the other. */
interface RoofLengths {
  /** The top of the roof, and the foot of the house under it. */
  readonly upM: number;
  readonly footM: number;
  /** Where each length begins and the last one ends. */
  readonly ends: readonly number[];
}

export interface SectionSeen {
  readonly plan: PlanAsk;
  readonly roofs: readonly number[];
  readonly cut: SectionCut;
  readonly house: HouseCut;
  /** The roofs that slope. */
  readonly sloped: ReadonlySet<number>;
  /** How thick the slab of a flat roof is, where a person said it. */
  readonly slabs: ReadonlyMap<number, number>;
  readonly behind: readonly SidePart[];
  readonly tables: readonly TableCut[];
  readonly heights: HouseHeights;
  readonly extent: Extent;
  /** Where its walls can be broken: between two heights with nothing between them. */
  readonly breaks: readonly HouseBreak[];
  readonly lengths: readonly RoofLengths[];
  /** The house along the ground, with where one of its parts ends and the next begins. */
  readonly along: readonly number[];
}

const CM = 100;
/** Two ends this near are one. */
const SAME_M = 0.005;
/** A thing whose foot is this near a roof stands on it. */
const ON_M = 0.3;

/** Parts that look the same from this side as one: a row of tables has many behind each other. */
function onceSeen(parts: readonly SidePart[]): readonly SidePart[] {
  const nearest = new Map<string, SidePart>();
  for (const part of parts) {
    const at = part.ring.map(({ right, up }) => `${Math.round(right * CM)} ${Math.round(up * CM)}`);
    nearest.set(`${part.look} ${at.sort().join()}`, part);
  }
  const kept = new Set(nearest.values());
  return parts.filter((part) => kept.has(part));
}

/** The tables and the rooms on a roof along the cut, and the free lengths between. */
function lengthsOn(
  { document, scene }: PlanAsk,
  { solids }: HouseCut,
  tables: readonly TableCut[],
  cut: SectionCut,
  roof: number,
): readonly RoofLengths[] {
  const { topM, footM } = scene.levels[roof] ?? { topM: 0, footM: 0 };
  const own = tables.filter(({ table }) => table.roof === roof);
  const rooms = solids.filter(
    (solid) => solid.part === 'body' && solid.roof !== roof && Math.abs(solid.footM - topM) < ON_M,
  );
  return spansIn(document.roofs[roof]?.corners ?? [], cut).flatMap(([from, to]) => {
    const inside = (part: { readonly from: number; readonly to: number }) =>
      part.to > from && part.from < to;
    const mine = own.filter(inside);
    if (mine.length === 0) return [];
    const ends = linesOf(
      [
        ...[from, to],
        ...[...mine, ...rooms.filter(inside)].flatMap((part) => [part.from, part.to]),
      ],
      SAME_M,
    );
    return [{ upM: topM, footM, ends }];
  });
}

/** The slabs that a person measured or typed. */
function slabsOf(
  document: StudioDocument,
  roofs: readonly number[],
  sloped: ReadonlySet<number>,
): ReadonlyMap<number, number> {
  return new Map(
    roofs.flatMap((i) => {
      const mm = sloped.has(i) ? undefined : floorOn(document, document.roofs[i]?.id ?? '')?.slabMm;
      return mm?.setBy === 'person' ? [[i, mm.value / MM_PER_M] as const] : [];
    }),
  );
}

type UpSpan = readonly [fromM: number, toM: number];
const upSpan = (points: readonly Across[]): UpSpan => {
  const ups = points.map(({ up }) => up);
  return [Math.min(...ups), Math.max(...ups)];
};

/** The slanting sides of an outline: left out in part, they would lie flatter than they are. */
const slants = (ring: readonly Across[]): readonly UpSpan[] =>
  ring.flatMap((to, i) => {
    const from = ring[(i || ring.length) - 1] as Across;
    const slanted = Math.abs(to.right - from.right) > SAME_M && Math.abs(to.up - from.up) > SAME_M;
    return slanted ? [upSpan([from, to])] : [];
  });

export function sectionSeen(
  plan: PlanAsk,
  steel: SteelAsked | null,
  roofs: readonly number[],
  words: DrawingWords,
): SectionSeen {
  const shown = new Set(roofs);
  const own = onRoofs(plan, shown);
  const { document } = plan;
  const cut = cutOf(own.tables);
  const tables = tablesCut(own, steel, cut);
  const crossed = new Set(tables.flatMap(({ rows }) => rows));
  const house = houseCut(own, shown, cut);
  const see = fromSide(cut.upDeg);
  const heights = houseHeights(plan, words, {
    roofs: shown,
    sees: (ring) => ring.some((at) => see({ ...at, up: 0 }).farM > cut.atM),
  });
  const behind = onceSeen(
    sideParts(
      { ...own, tables: own.tables.filter((table) => !crossed.has(table)) },
      heights.things,
      cut.upDeg,
      cut.atM,
    ),
  );
  const along = roofs.flatMap((i) => {
    const roof = document.roofs[i];
    return roof === undefined || standsOn(document, roof) !== null
      ? []
      : spansIn(roof.corners, cut);
  });
  const sloped = new Set(own.scene.faces.map(({ roof }) => roof));
  const masts = heights.rods.map(({ at, footM, topM }) => {
    const { right } = see({ ...at, up: 0 });
    return [footM, topM].map((up) => ({ right, up }));
  });
  const points = [
    ...masts.flat(),
    ...behind.flatMap(({ ring }) => ring),
    ...house.solids.flatMap(({ ring }) => ring),
    ...house.lines.flat(),
    ...tables.flatMap(({ parts }) => parts.flatMap(({ ring }) => ring)),
  ];
  const all = extentOf(points);
  const levels = heights.listed.map(({ upM }) => upM);
  // Only bare wall is left out: nothing that stands on the house, and none of its slopes.
  const whole = [
    ...[...masts, ...house.lines].map(upSpan),
    ...house.solids.flatMap(({ ring }) => slants(ring)),
    ...behind.flatMap(({ look, ring }) => (look === 'house' ? slants(ring) : [upSpan(ring)])),
    ...tables.flatMap(({ parts }) => parts.map(({ ring }) => upSpan(ring))),
  ];
  return {
    ...{ plan: own, roofs, cut, house, behind, tables, heights },
    ...{ sloped, slabs: slabsOf(document, roofs, sloped) },
    extent: {
      right: all.right,
      up: [Math.min(0, all.up[0]), Math.max(all.up[1], ...levels)],
    },
    breaks: breaksIn([...points.map(({ up }) => up), ...levels], whole),
    lengths: [...new Set(tables.map(({ table }) => table.roof))].flatMap((roof) =>
      lengthsOn(own, house, tables, cut, roof),
    ),
    along: linesOf(along.flat()),
  };
}
