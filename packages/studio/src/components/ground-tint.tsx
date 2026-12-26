'use client';
import type { SceneLightView } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { useThree } from '@react-three/fiber';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { Color } from 'three';

/**
 * The hour's light on the pictures laid on the ground: the ground photo, its
 * surround, the roof tops wearing the photo, your own picture and the bare ground. They take no
 * light of the scene's (drawn as taken), so the hour reaches them as one tint: as taken with the
 * sun well up, warmer and dimmer toward the horizon, a cool dusk under it, never under the domain's
 * floor. Only with the sun shown in 3D; in the top view, in LiDAR and with the sun closed they are
 * as taken.
 */

/** How far the tint leans to the sunrise's warm light, and to the dusk's cool blue, at most. */
const WARM_SHARE = 0.3;
const COOL_SHARE = 0.35;
const WHITE = new Color(1, 1, 1);

export function groundTintOf(light: SceneLightView, palette: ThemePalette, on: boolean): Color {
  if (!on) return WHITE;
  return new Color(1, 1, 1)
    .lerp(new Color(palette['scene-sun-dawn']), WARM_SHARE * light.warmth)
    .lerp(new Color(palette['scene-sky-dusk-zenith']), COOL_SHARE * light.cool)
    .multiplyScalar(light.ground);
}

/** A material the tint reaches, and its own colour the tint is laid over. */
interface Tinted {
  readonly material: { readonly color: Color };
  readonly base: Color;
}

const TintContext = createContext<{ add: (tinted: Tinted) => () => void } | null>(null);

/**
 * Hands the tint to every material that asked for it, set in place: the hour moving makes no new
 * material and draws no roof again (B2), one frame only.
 */
export function GroundTint({ tint, children }: { tint: Color; children: ReactNode }) {
  const invalidate = useThree((three) => three.invalidate);
  const tinted = useRef(new Set<Tinted>());
  const now = useRef(new Color(1, 1, 1));
  useLayoutEffect(() => {
    now.current.copy(tint);
    for (const each of tinted.current) each.material.color.copy(each.base).multiply(tint);
    invalidate();
  }, [tint, invalidate]);
  const value = useMemo(
    () => ({
      add: (each: Tinted) => {
        tinted.current.add(each);
        each.material.color.copy(each.base).multiply(now.current);
        return () => {
          tinted.current.delete(each);
        };
      },
    }),
    [],
  );
  return <TintContext.Provider value={value}>{children}</TintContext.Provider>;
}

/**
 * A ref for a material the tint reaches, over its own colour (`base`, white for a picture); with no
 * `GroundTint` over it, the material keeps its own colour.
 */
export function useGroundTinted(base: Color | string | number = 1) {
  const tint = useContext(TintContext);
  const off = useRef<(() => void) | null>(null);
  const key = base instanceof Color ? base.getHexString() : String(base);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key holds the base's colour
  return useCallback(
    (material: { readonly color: Color } | null) => {
      off.current?.();
      off.current = null;
      if (material === null) return;
      const own = typeof base === 'number' ? new Color(base, base, base) : new Color(base);
      if (tint === null) material.color.copy(own);
      else off.current = tint.add({ material, base: own });
    },
    [tint, key],
  );
}
