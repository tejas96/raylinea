import type { WalkwayRule } from './steel-facts';

/**
 * Each market's rule for a walkway's edges, as its pack names it. A market with none in
 * its pack says "Check your country's rule" and assumes nothing. A number one rule borrows from
 * another source says so beside it.
 */

/** ISO 14122-4: a fixed ladder climbing more than 3 m takes a cage or a fall-arrest line. */
export const LADDER_GUARD_ISO = { fromM: 3, source: 'ISO 14122-4' } as const;

/** The height from which a ladder takes a guard, and its source: ISO's where the rule names none. */
export function ladderGuardOf(rule: WalkwayRule): {
  readonly fromM: number;
  readonly source: string;
} {
  return rule.ladderGuardFromM === null
    ? LADDER_GUARD_ISO
    : { fromM: rule.ladderGuardFromM, source: rule.source };
}

/** Each rule, with its source. */
export const WALKWAY_RULES: Readonly<Record<'in' | 'us' | 'eu' | 'uk' | 'de' | 'au', WalkwayRule>> =
  {
    in: {
      railFromM: 1.2,
      railNearEdgeM: null,
      topRailM: { least: 0.9, most: null },
      topRailHigh: null,
      topRailKg: 90,
      gapMostM: 0.2,
      toeLeastM: 0.15,
      toeClearMostM: 0.06,
      // IS 4912 names no ladder guard: ISO 14122-4 stands (`ladderGuardOf`).
      ladderGuardFromM: null,
      edgeFallToGroundM: null,
      wayIn: { widthM: 0.75, rails: true, source: 'CEA 2023 Reg 121(1)(i)' },
      loads: {
        areaKnM2: 1.5,
        pointKn: 1.5,
        source: 'IS 875 Part 2 for an accessible roof; EN 516 for a point',
      },
      source: 'IS 4912 cl. 5.2, 7.1, 7.3.1, 7.3.3, 7.4; CEA 2023 Reg 121(1)(i)',
    },
    us: {
      railFromM: 1.2,
      railNearEdgeM: null,
      topRailM: { least: 0.99, most: 1.15 },
      topRailHigh: null,
      // 200 lb.
      topRailKg: 90.7,
      gapMostM: 'halfway',
      toeLeastM: 0.09,
      toeClearMostM: null,
      ladderGuardFromM: 7.3,
      edgeFallToGroundM: null,
      wayIn: null,
      source: 'OSHA 1910.28, 1910.29',
    },
    eu: {
      railFromM: 0.5,
      railNearEdgeM: null,
      topRailM: { least: 1, most: 1.1 },
      topRailHigh: null,
      topRailKg: null,
      gapMostM: 0.5,
      toeLeastM: 0.1,
      toeClearMostM: null,
      ladderGuardFromM: 3,
      edgeFallToGroundM: null,
      wayIn: null,
      source: 'ISO 14122-3, ISO 14122-4',
    },
    uk: {
      railFromM: 0,
      railNearEdgeM: null,
      topRailM: { least: 0.95, most: null },
      topRailHigh: null,
      topRailKg: null,
      gapMostM: 0.47,
      toeLeastM: 0.15,
      toeClearMostM: null,
      // HSG33 names no ladder guard: ISO 14122-4 stands (`ladderGuardOf`).
      ladderGuardFromM: null,
      edgeFallToGroundM: 2,
      wayIn: null,
      source: 'HSE HSG33',
    },
    de: {
      railFromM: 1,
      railNearEdgeM: null,
      topRailM: { least: 1, most: null },
      topRailHigh: { fallOverM: 12, leastM: 1.1 },
      topRailKg: null,
      // A top rail, a mid rail and a toe board, with no toe height named.
      gapMostM: 'halfway',
      toeLeastM: null,
      toeClearMostM: null,
      // ASR A2.1 names no ladder guard: ISO 14122-4 stands (`ladderGuardOf`).
      ladderGuardFromM: null,
      edgeFallToGroundM: null,
      wayIn: null,
      source: 'ASR A2.1',
    },
    au: {
      // By the distance to an edge: one source only.
      railFromM: null,
      railNearEdgeM: 2,
      topRailM: { least: 0.9, most: 1.1 },
      topRailHigh: null,
      topRailKg: null,
      // A knee rail.
      gapMostM: 0.56,
      toeLeastM: 0.1,
      toeClearMostM: null,
      // The sources give 3.5 or 6 m: the lower stands.
      ladderGuardFromM: 3.5,
      // Borrowed from NSW's own rule, not AS 1657: 3 m from an edge.
      edgeFallToGroundM: 3,
      wayIn: null,
      source: 'AS 1657 (makers); NSW',
    },
  };
