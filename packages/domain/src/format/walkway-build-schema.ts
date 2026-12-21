import { z } from 'zod';
import { STEEL_USE_DAYS } from './steel-ranges';
import type { WalkwayBuild } from './walkway-build';

/**
 * `pack.formats.steel.walkway.build` as a row stores it (`T-M05-005`): what a walkway is built of
 * and how close its supports stand. A row stored before it reads the code's start, whole; one stored
 * before the grating's depth and the lifeline anchor reads those two from the start (`walkwayBuildOf`).
 */

const metres = z.number().min(0).max(20);
const degrees = z.number().min(0).max(90);
const kgM2 = z.number().positive().max(500);
const sectionKey = z.string().min(1).max(40);
const source = z.string().min(1).max(400);

const walkwayBuildSchema = z.object({
  gratingSpanM: metres,
  stringerSpanM: metres,
  gratingStockM: metres,
  kgM2: z.object({ frp: kgM2, aluminium: kgM2, gi: kgM2, rubber: kgM2, concrete: kgM2 }),
  stringer: sectionKey,
  railPipe: sectionKey,
  postEveryM: metres,
  stepEveryM: metres,
  seamClampEveryM: metres,
  cleatsFromDeg: degrees,
  stepsFromDeg: degrees,
  railBesideFromDeg: degrees,
  fragileKeepM: metres,
  edgeNearM: metres,
  tallLowM: metres,
  guard: z.enum(['cage', 'line']),
  stairsFromDays: z.number().min(STEEL_USE_DAYS.min).max(STEEL_USE_DAYS.max),
  // Names a source for each of the build's numbers, so it is longer than one fact's.
  source: z.string().min(1).max(800),
});

const anchor = z.object({ kn: z.number().positive().max(200), source: z.string().min(1).max(400) });

/** The build as a row stores it, the fields it may lack read from `start`. */
export const walkwayBuildOf = (start: Pick<WalkwayBuild, 'gratingMm' | 'anchor'>) =>
  walkwayBuildSchema.extend({
    gratingMm: z.number().positive().max(200).optional().default(start.gratingMm),
    anchor: anchor.optional().default(start.anchor),
  });

/** A market's rule for a walkway's edges, as a pack row stores it (`WalkwayRule`). */
export const walkwayRuleSchema = z.object({
  railFromM: metres.nullable(),
  railNearEdgeM: metres.nullable(),
  topRailM: z.object({ least: metres, most: metres.nullable() }),
  topRailHigh: z.object({ fallOverM: metres, leastM: metres }).nullable(),
  topRailKg: z.number().positive().max(1_000).nullable(),
  gapMostM: z.union([metres, z.literal('halfway')]).nullable(),
  toeLeastM: metres.nullable(),
  toeClearMostM: metres.nullable(),
  ladderGuardFromM: metres.nullable(),
  edgeFallToGroundM: metres.nullable(),
  wayIn: z.object({ widthM: metres, rails: z.boolean(), source }).nullable(),
  loads: z
    .object({
      areaKnM2: z.number().positive().max(50),
      pointKn: z.number().positive().max(50),
      source,
    })
    .optional(),
  source,
});
