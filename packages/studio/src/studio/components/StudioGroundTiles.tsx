'use client';
import type { GroundTile } from '@raylinea/data/react';
import type { GroundBox } from '@raylinea/domain';
import { theme } from '@raylinea/theme';
import { useFrame, useThree } from '@react-three/fiber';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  CustomBlending,
  type MeshBasicMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  SRGBColorSpace,
  SrcAlphaFactor,
  type Texture,
  TextureLoader,
} from 'three';
import { useGroundTinted } from './ground-tint';

/**
 * Google's sharp tiles on the ground (the owner's plan of 11 Dec 2026): loaded from
 * Google as the view asks for them, faded in over the picture under them, kept while they are
 * among the newest in memory, and let go oldest first. A tile that fails leaves the picture under
 * it showing; the first four failing with none loaded (Google refused them, or its daily limit)
 * pause the tiles until the session is renewed or the browser is back online.
 */

/** Tiles kept in memory: about 90 MB at 64, and 45 MB at 32 on a device the scene treats as small. */
const KEPT = 64;
const KEPT_SMALL = 32;
/** The first tiles of an opening: all of them failing with none loaded pauses the tiles. */
const FIRST_ASKS = 4;
/** A tile fades in over this long (none with Reduce Motion). */
const FADE_MS = theme.motion.durations.fade;
/** Each zoom draws over the coarser ones, inside its band's one draw-order step. */
const ZOOM_ORDER_STEP = 0.01;
/** Zooms are counted from here for the order: every tile zoom lies above it. */
const ZOOM_ORDER_FROM = 10;
const ANISOTROPY = 8;

interface Kept {
  readonly tile: GroundTile;
  texture: Texture | null;
  /** When it arrived; it fades in from then. */
  shownAt: number;
  used: number;
}

const loader = new TextureLoader().setCrossOrigin('anonymous');

/** The part of its picture a tile draws: its shown part, as shares of its ground (v runs north). */
function cropTo(texture: Texture, tile: GroundTile, shown: GroundBox) {
  const across = tile.east - tile.west;
  const along = tile.north - tile.south;
  texture.offset.set((shown.west - tile.west) / across, (shown.south - tile.south) / along);
  texture.repeat.set((shown.east - shown.west) / across, (shown.north - shown.south) / along);
}

/**
 * One tile, flat on the ground over its shown part (`GroundTile`), faded in, tinted with the hour
 * as the picture is.
 */
function TileMesh({
  kept,
  shown,
  order,
  opacity,
  light,
  still,
}: {
  kept: Kept;
  shown: GroundBox;
  order: number;
  opacity: number;
  light: number;
  still: boolean;
}) {
  const tinted = useGroundTinted(light);
  const material = useRef<MeshBasicMaterial | null>(null);
  const held = useCallback(
    (made: MeshBasicMaterial | null) => {
      material.current = made;
      tinted(made);
    },
    [tinted],
  );
  const invalidate = useThree((three) => three.invalidate);
  const { texture } = kept;
  useFrame(() => {
    const now = material.current;
    if (now === null) return;
    const share = still ? 1 : Math.min(1, (performance.now() - kept.shownAt) / FADE_MS);
    if (now.opacity !== share * opacity) {
      now.opacity = share * opacity;
      if (share < 1) invalidate();
    }
  });
  return (
    <mesh
      renderOrder={order}
      rotation-x={-Math.PI / 2}
      position={[(shown.west + shown.east) / 2, 0, -(shown.south + shown.north) / 2]}
    >
      <planeGeometry args={[shown.east - shown.west, shown.north - shown.south]} />
      <meshBasicMaterial
        ref={held}
        map={texture}
        toneMapped={false}
        // Drawn with the solid parts, in its order: three.js draws every see-through mesh after
        // every solid one, so a see-through tile painted over the straight-down picture laid on it.
        // Its own blending still fades it in.
        transparent={false}
        opacity={0}
        // As every ground layer: the canvas stays opaque through the fade (`GroundLayer`).
        blending={CustomBlending}
        blendSrc={SrcAlphaFactor}
        blendDst={OneMinusSrcAlphaFactor}
        blendSrcAlpha={OneFactor}
        blendDstAlpha={OneMinusSrcAlphaFactor}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}

/** The asks of this opening, for the pause after the first four fail. */
interface Asks {
  failed: number;
  loaded: number;
  paused: boolean;
}
const FRESH: Asks = { failed: 0, loaded: 0, paused: false };

export const StudioGroundTiles = memo(function StudioGroundTiles({
  tiles,
  session,
  wideZoom,
  sharpOrder,
  viewZoom,
  opacity = 1,
  light = 1,
  small,
  still,
  onSharpest,
}: {
  /** The tiles the view and the roof patch want now. */
  tiles: readonly GroundTile[];
  /** The tile session's address: a new one (renewed) tries again after a pause. */
  session: string;
  /** The wide picture's zoom: a coarser tile lies under it, a sharper one over it. */
  wideZoom: number;
  /** The draw order of the wide picture (`sharpOrderOf`); its wider picture's is one less. */
  sharpOrder: number;
  /**
   * The zoom the view draws tiles at; `null` outside the top view. A kept tile more than one zoom
   * sharper is not drawn: zoomed far out, Google's sharpest photos — often another capture, in
   * another tone — would show as a patch.
   */
  viewZoom: number | null;
  opacity?: number;
  light?: number;
  /** A device the scene treats as small keeps half as many tiles. */
  small: boolean;
  /** Reduce Motion: a tile shows at once. */
  still: boolean;
  /** Told the sharpest zoom drawn of the tiles wanted now, `null` with none: Google's line follows it. */
  onSharpest: (zoom: number | null) => void;
}) {
  const invalidate = useThree((three) => three.invalidate);
  const kept = useRef(new Map<string, Kept>());
  const asks = useRef<Asks>({ ...FRESH });
  const [, setArrived] = useState(0);
  const [online, setOnline] = useState(0);

  // A renewed session, or the browser back online, tries the tiles again after a pause.
  useEffect(() => {
    const back = () => setOnline((times) => times + 1);
    window.addEventListener('online', back);
    return () => window.removeEventListener('online', back);
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new session or a return online is the reason to try again
  useEffect(() => {
    if (asks.current.paused) asks.current = { ...FRESH };
  }, [session, online]);

  useEffect(() => {
    const now = performance.now();
    const wanted = new Set(tiles.map((tile) => tile.key));
    for (const tile of tiles) {
      const have = kept.current.get(tile.key);
      if (have !== undefined) {
        have.used = now;
        continue;
      }
      if (asks.current.paused) continue;
      const entry: Kept = { tile, texture: null, shownAt: 0, used: now };
      kept.current.set(tile.key, entry);
      loader.load(
        tile.image,
        (texture) => {
          if (kept.current.get(tile.key) !== entry) {
            texture.dispose();
            return;
          }
          texture.colorSpace = SRGBColorSpace;
          texture.anisotropy = ANISOTROPY;
          if (tile.shown !== null) cropTo(texture, tile, tile.shown);
          entry.texture = texture;
          entry.shownAt = performance.now();
          asks.current.loaded += 1;
          setArrived((count) => count + 1);
          invalidate();
        },
        undefined,
        () => {
          // A failed tile leaves the picture under it; it is asked again on a later view.
          if (kept.current.get(tile.key) === entry) kept.current.delete(tile.key);
          const run = asks.current;
          run.failed += 1;
          if (run.loaded === 0 && run.failed >= FIRST_ASKS) run.paused = true;
        },
      );
    }
    // The oldest let go first, never one the view wants now.
    const cap = small ? KEPT_SMALL : KEPT;
    const oldest = [...kept.current.values()]
      .filter((each) => !wanted.has(each.tile.key))
      .sort((a, b) => a.used - b.used);
    while (kept.current.size > cap && oldest.length > 0) {
      const gone = oldest.shift() as Kept;
      gone.texture?.dispose();
      kept.current.delete(gone.tile.key);
    }
  }, [tiles, small, invalidate]);

  // Every tile goes with the ground.
  useEffect(() => {
    const held = kept.current;
    return () => {
      for (const each of held.values()) each.texture?.dispose();
      held.clear();
    };
  }, []);

  const wantedKeys = new Set(tiles.map((tile) => tile.key));
  const drawn = [...kept.current.values()].filter(
    (each) =>
      each.texture !== null &&
      (wantedKeys.has(each.tile.key) || (viewZoom !== null && each.tile.zoom <= viewZoom + 1)),
  );
  const sharpest = drawn.reduce<number | null>(
    (best, each) =>
      wantedKeys.has(each.tile.key) && (best === null || each.tile.zoom > best)
        ? each.tile.zoom
        : best,
    null,
  );
  useEffect(() => onSharpest(sharpest), [sharpest, onSharpest]);

  return (
    <>
      {drawn.map((each) => {
        const { shown } = each.tile;
        return shown === null ? null : (
          <TileMesh
            key={each.tile.key}
            kept={each}
            shown={shown}
            // A tile no sharper than the wide picture lies under it, over the wider one.
            order={
              sharpOrder -
              (each.tile.zoom <= wideZoom ? 1 : 0) +
              (each.tile.zoom - ZOOM_ORDER_FROM) * ZOOM_ORDER_STEP
            }
            opacity={opacity}
            light={light}
            still={still}
          />
        );
      })}
    </>
  );
});
