import type { StudioScreen } from '@raylinea/data/react';
import { useEffect, useMemo } from 'react';
import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  RGBAFormat,
  UnsignedByteType,
  Vector4,
} from 'three';

/** Sunlight on the street as the scene samples it: its texture and its box on the ground. */
export interface StreetTexture {
  readonly texture: DataTexture;
  /** West, south, east, north, in metres on the design's ground. */
  readonly box: Vector4;
  /** How many rows are in: a new value each band, so the scene draws again. */
  readonly rowsDone: number;
}

const RGBA = 4;
const FULL = 255;

/**
 * The street's sunlight as one texture (S2.6, H11): a metre a texel, smooth between
 * them as the graphics chip blends its neighbours; its red the share, its alpha whether the metre is
 * worked — so the street fills in band by band as its answers come, with no new texture for each.
 */
export function useStreetTexture(street: StudioScreen['site']['street']): StreetTexture | null {
  const box = street?.box ?? null;
  const made = useMemo(() => {
    // A street with no cell (nothing to work) has no texture.
    if (box === null || box.cols * box.rows === 0) return null;
    const texture = new DataTexture(
      new Uint8Array(box.cols * box.rows * RGBA),
      box.cols,
      box.rows,
      RGBAFormat,
      UnsignedByteType,
    );
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearFilter;
    texture.wrapS = ClampToEdgeWrapping;
    texture.wrapT = ClampToEdgeWrapping;
    const east = box.west + box.cols * box.cellM;
    const north = box.south + box.rows * box.cellM;
    return { texture, box: new Vector4(box.west, box.south, east, north) };
  }, [box]);
  useEffect(() => {
    if (made === null || street === null) return;
    const pixels = made.texture.image.data as Uint8Array;
    const worked = street.rowsDone * street.box.cols;
    for (let i = 0; i < worked; i += 1) {
      const share = street.shares[i] ?? Number.NaN;
      if (!Number.isFinite(share)) continue;
      pixels[i * RGBA] = Math.round(share * FULL);
      pixels[i * RGBA + RGBA - 1] = FULL;
    }
    made.texture.needsUpdate = true;
  }, [made, street]);
  useEffect(() => () => made?.texture.dispose(), [made]);
  const rowsDone = street?.rowsDone ?? 0;
  return useMemo(() => (made === null ? null : { ...made, rowsDone }), [made, rowsDone]);
}
