import type { GroundPoint } from './ground';

/** One place of the ground, to the centimetre. */
export const placeKey = ({ east, north }: GroundPoint): string =>
  `${east.toFixed(2)},${north.toFixed(2)}`;

/** Ways from above in their straight stretches, each once however many ways lie in it. */
export function stretchesOnce(
  ways: readonly (readonly GroundPoint[])[],
): readonly (readonly [GroundPoint, GroundPoint])[] {
  const seen = new Set<string>();
  return ways.flatMap((points) =>
    points.slice(1).flatMap((to, i): (readonly [GroundPoint, GroundPoint])[] => {
      const from = points[i] as GroundPoint;
      const ends = [placeKey(from), placeKey(to)].sort();
      const stretch = ends.join(' ');
      if (ends[0] === ends[1] || seen.has(stretch)) return [];
      seen.add(stretch);
      return [[from, to]];
    }),
  );
}
