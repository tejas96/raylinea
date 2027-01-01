import type { BuildingAnswer, CoordinateBox } from '@raylinea/contracts';
import { type Coordinate, groundOf } from '@raylinea/domain';
import type { KeptBuilding } from './site-data-kept';

/** Which kept building answers a point: the one Google would answer it with, asked again. */

/** Google answers the building whose middle is nearest a point, and none past about 50 m. */
const BUILDING_REACH_M = 50;
/** Two answers whose middles lie this close are one building: Google gives a building one middle. */
const SAME_BUILDING_M = 0.5;
export type KeptAnswer = NonNullable<KeptBuilding['answer']>;

export const pointBox = (at: Coordinate): CoordinateBox => ({ southWest: at, northEast: at });

export const metresApart = (a: Coordinate, b: Coordinate) => {
  const by = groundOf(a, b);
  return Math.hypot(by.east, by.north);
};

export const boxHolds = (box: CoordinateBox, at: Coordinate) =>
  at.latitude >= box.southWest.latitude &&
  at.latitude <= box.northEast.latitude &&
  at.longitude >= box.southWest.longitude &&
  at.longitude <= box.northEast.longitude;

/** A kept answer as the port's: an answer kept before boxes were kept holds only its middles. */
export const answerOf = (kept: KeptAnswer): BuildingAnswer => ({
  ...kept,
  box: kept.box ?? pointBox(kept.middle),
  faces: kept.faces.map((face) => ({ ...face, box: face.box ?? pointBox(face.middle) })),
  reply: kept.reply ?? null,
});

/**
 * Google's answer for a point, from the buildings kept near it: the one whose middle is nearest,
 * within 50 m, and only when the point lies on one of its faces. Google answers the building whose
 * middle is nearest, so a point on that building's faces is answered the same building again.
 */
export function buildingAtPoint<T extends { readonly answer: KeptAnswer }>(
  at: Coordinate,
  kept: readonly T[],
): T | null {
  let nearest: T | null = null;
  let nearestM = BUILDING_REACH_M;
  for (const one of kept) {
    const away = metresApart(at, one.answer.middle);
    if (away <= nearestM) {
      nearest = one;
      nearestM = away;
    }
  }
  if (nearest === null) return null;
  // A building kept for several points is kept several times, some before boxes were kept.
  const middle = nearest.answer.middle;
  return (
    kept.find(
      (one) =>
        metresApart(middle, one.answer.middle) < SAME_BUILDING_M &&
        one.answer.faces.some((face) => face.box !== undefined && boxHolds(face.box, at)),
    ) ?? null
  );
}

/** Where the points a kept building could answer lie: a box, and how far round it. */
export function answersWithin(answer: KeptAnswer): {
  readonly box: CoordinateBox;
  readonly reachM: number;
} {
  const { southWest, northEast } = answer.box ?? pointBox(answer.middle);
  const { latitude, longitude } = answer.middle;
  return {
    box: {
      southWest: {
        latitude: Math.min(southWest.latitude, latitude),
        longitude: Math.min(southWest.longitude, longitude),
      },
      northEast: {
        latitude: Math.max(northEast.latitude, latitude),
        longitude: Math.max(northEast.longitude, longitude),
      },
    },
    reachM: BUILDING_REACH_M,
  };
}
