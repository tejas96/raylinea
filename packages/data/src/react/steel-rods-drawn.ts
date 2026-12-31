import {
  outlineTwoWays,
  type RoofScene,
  rodNumbersOf,
  type ScreenPoint,
  type StudioDocument,
} from '@raylinea/domain';
import { floorUpAt, type V3 } from '@raylinea/domain/studio-kernel';
import type { SteelRodDrawn } from './steel-drawn';
import { pxFromLine, STEEL_FINGER_PX } from './steel-pick';
import type { SteelScreenOf } from './studio-pointing';

/**
 * The lightning rods as the Structure step draws them: each on its own foot on the
 * roof's floor, with its two earth strips, and the one open at the foot picked in the studio blue.
 */

/** Each rod of the design, its foot on its roof's floor and its earth strips; the open one picked. */
export function steelRodsOf(
  document: StudioDocument | null,
  scene: RoofScene,
  picked: string | null,
): readonly SteelRodDrawn[] {
  const rods = document?.panels?.safety.rods ?? [];
  const numbers = document === null ? null : rodNumbersOf(document);
  const roofs = document?.roofs ?? [];
  return rods.flatMap((rod) => {
    const index = roofs.findIndex((roof) => roof.id === rod.on);
    const roof = roofs[index];
    if (roof === undefined) return [];
    const up = floorUpAt(scene, index, rod.at);
    return [
      {
        ...{ id: rod.id, on: rod.on, heightM: rod.height.metres, picked: rod.id === picked },
        n: numbers?.get(rod.id) ?? null,
        foot: [rod.at.east, rod.at.north, up] as V3,
        strips: outlineTwoWays(roof.corners, rod.at).map((edge): readonly V3[] => [
          [rod.at.east, rod.at.north, up],
          [edge.east, edge.north, floorUpAt(scene, index, edge)],
          [edge.east, edge.north, 0],
        ]),
      },
    ];
  });
}

/** The rod a finger lies on, from its foot to its top, within a finger; `null` with none. */
export function steelRodTapped(
  rods: readonly SteelRodDrawn[],
  screenOf: SteelScreenOf,
  at: ScreenPoint,
): string | null {
  let best: { readonly id: string; readonly px: number } | null = null;
  for (const rod of rods) {
    const [e, n, u] = rod.foot;
    const a = screenOf(e, n, u);
    const b = screenOf(e, n, u + rod.heightM);
    if (a === null || b === null) continue;
    const px = pxFromLine(at, a, b);
    if (px <= STEEL_FINGER_PX && (best === null || px < best.px)) best = { id: rod.id, px };
  }
  return best?.id ?? null;
}
