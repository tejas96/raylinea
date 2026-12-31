'use client';
import type { GroundPoint } from '@raylinea/domain';
import { Html } from '@react-three/drei';

/** Over the scene, under the page's own parts. */
const MARK_LAYER: [number, number] = [2, 0];

/** A drawn corner Match a corner's second tap aims at: in the top view every roof lies flat. */
export type MatchCorner = GroundPoint;

/**
 * Match a corner's marks (board v7 frame 7): the corner tapped on the photo, and every drawn
 * corner grown to a big target for the second tap. Each stays its own size on the screen.
 */
export function StudioLineUpMarks({
  photo,
  corners,
}: {
  /** The photo's corner, tapped first; `null` before it. */
  photo: GroundPoint | null;
  corners: readonly MatchCorner[];
}) {
  if (photo === null) return null;
  return (
    <>
      <Html position={[photo.east, 0, -photo.north]} center zIndexRange={MARK_LAYER}>
        <span className="hg-line-up-mark" data-kind="photo" />
      </Html>
      {corners.map((corner) => (
        <Html
          key={`${corner.east}:${corner.north}`}
          position={[corner.east, 0, -corner.north]}
          center
          zIndexRange={MARK_LAYER}
        >
          <span className="hg-line-up-mark" data-kind="corner" />
        </Html>
      ))}
    </>
  );
}
