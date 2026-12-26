'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import { ringAreaM2 } from '@raylinea/domain/studio-kernel';
import { useState } from 'react';
import type { GroundBox } from '../components/camera-poses';

/** The camera's frame for taps on the roof, and whether the view now holds still. */
export interface SteelTapFrame {
  readonly ask: object;
  readonly box: GroundBox;
  /** The tapped roofs' top: the camera looks at the roof being tapped, not over it. */
  readonly upM: number;
  /** A tap was given: from now nothing at the foot or the top moves the view under the finger. */
  readonly firm: boolean;
}

interface Held {
  readonly key: string;
  readonly ask: object;
  readonly box: GroundBox;
  readonly upM: number;
  /** What the foot said as the taps began: the first tap changes it. */
  readonly began: string;
  /** The taps it was asked for still run: the same kind started again later is framed again. */
  readonly live: boolean;
}

/** What the foot says of the taps, as one word: a tap kept, waiting or refused changes it. */
const saidOf = ({ steel }: StudioScreen): string => {
  const tap = steel.roofs.tap;
  return tap === null ? '' : `${tap.marked}|${tap.waits}|${tap.refused?.why ?? ''}`;
};

/**
 * Roofs that fill less of their box than this lie in wings (an L, a T, a U): their box is as big as
 * the house, so the camera goes to their largest sloped side instead, and comes close.
 */
const WINGS_SHARE = 0.6;

const boxOf = (points: readonly GroundPoint[]): GroundBox => {
  const easts = points.map((at) => at.east);
  const norths = points.map((at) => at.north);
  return {
    west: Math.min(...easts),
    east: Math.max(...easts),
    south: Math.min(...norths),
    north: Math.max(...norths),
  };
};

/** The box the camera frames for these roofs, tapped or opened on the card, and their top; `null` where none is drawn. */
export function roofsFrameOf(studio: StudioScreen, on: readonly string[]) {
  // The roofs as drawn on the picture shown, where the scene's faces and levels stand.
  const roofs = studio.shown?.roofs ?? [];
  const tapped = roofs.flatMap((roof, index) => (on.includes(roof.id) ? [{ roof, index }] : []));
  const corners = tapped.flatMap(({ roof }) => roof.corners);
  if (corners.length === 0) return null;
  const outline = boxOf(corners);
  const tops = tapped.map(({ index }) => studio.scene.levels[index]?.topM ?? 0);
  const areaM2 = tapped.reduce((sum, { roof }) => sum + ringAreaM2(roof.corners), 0);
  const boxM2 = (outline.east - outline.west) * (outline.north - outline.south);
  const indices = new Set(tapped.map(({ index }) => index));
  const largest = studio.scene.faces
    .filter((face) => indices.has(face.roof))
    .reduce<{ readonly corners: readonly GroundPoint[]; readonly m2: number } | null>(
      (best, face) => {
        const m2 = ringAreaM2(face.corners);
        return best !== null && best.m2 >= m2 ? best : { corners: face.corners, m2 };
      },
      null,
    );
  const winged = largest !== null && areaM2 < WINGS_SHARE * boxM2;
  return { box: winged ? boxOf(largest.corners) : outline, upM: Math.max(...tops) };
}

/**
 * Taps on the roof go close to the roofs being tapped:
 * as a kind of tap starts, the camera frames their outline whole in the room it has, or a winged roof's
 * largest side. Then the view
 * stays the person's: once a tap is given, nothing at the foot or the top moves the view under the
 * finger, so the rib beside the first is still where it was seen. The ask stands after the taps end:
 * an older frame never takes over and flies the view back.
 */
export function useSteelTapFrame(studio: StudioScreen): SteelTapFrame | null {
  const foot = studio.step === 'structure' ? studio.steel.foot : null;
  const tapping = foot?.kind === 'tap' ? foot : null;
  const key = tapping === null ? null : `${tapping.tap}|${tapping.on.join(',')}`;
  const said = saidOf(studio);
  const [held, setHeld] = useState<Held | null>(null);
  if (tapping !== null && key !== null && (held?.key !== key || !held.live)) {
    const roofs = roofsFrameOf(studio, tapping.on);
    if (roofs !== null) setHeld({ key, ask: {}, ...roofs, began: said, live: true });
  } else if (tapping === null && held?.live === true) {
    setHeld({ ...held, live: false });
  } else if (held?.live === true && held.began === '' && said !== '') {
    // The foot's words came a render after the taps began: they are where the taps begin.
    setHeld({ ...held, began: said });
  }
  if (held === null) return null;
  const firm = held.live && key === held.key && said !== held.began;
  return { ask: held.ask, box: held.box, upM: held.upM, firm };
}
