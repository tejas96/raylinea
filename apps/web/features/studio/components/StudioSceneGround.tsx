'use client';
import type { SkyGroundLaid, StudioPicture } from '@raylinea/data/react';
import type { GroundBox, GroundPoint } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { Grid } from '@react-three/drei';
import { memo } from 'react';
import { useGroundTinted } from './ground-tint';
import type { RoofTopPicture } from './photo-reader';
import { clearOf } from './picture-ground-room';
import type { GroundPicture } from './StudioGroundLayer';
import { StudioGroundShift } from './StudioGroundShift';
import { StudioOwnGround } from './StudioOwnGround';
import { StudioPictureGround } from './StudioPictureGround';
import { StudioSkyGround } from './StudioSkyGround';
import { scaledBox } from './scene-pictures';
import type { SceneRoom } from './scene-room';

/** Compare's sky picture lays no roof top: the roofs wear the photo over it. */
const NO_TOP = () => undefined;

/** How high the grid lies over the ground, so the two never fight. */
const GRID_LIFT_M = 0.02;

/**
 * The scene's ground: the sky picture, stretched about the pin by the first true
 * length, or plain ground; your own picture laid on it; and the grid where no picture is the
 * ground. LiDAR's scan takes its place: it hides, still loaded, so the roofs keep
 * the picture their tops wear.
 */
/** How bright the picture is drawn while LiDAR's scan is on its way: dim, as the scan's ground. */
const WAITING_LIGHT = 0.42;

/**
 * Which ground is drawn: the ground plan's band (the shown sky picture's, else Compare's), whether
 * it is the ground itself (`shown`, the sky picture showing), whether the shown picture lies over
 * it (the straight-down one), and Compare's sky picture where it has no ground plan (the fallback).
 */
function groundsOf(picture: StudioPicture, under: StudioPicture | null) {
  const shownGround = picture.kind === 'sky' ? picture.ground : null;
  const underSky = under?.kind === 'sky' ? under : null;
  const shown = shownGround !== null && picture.kind === 'sky' && picture.source === 'google';
  return {
    band: shownGround ?? underSky?.ground ?? null,
    shown,
    // The shown picture lies over the band (the straight-down one), not the band's own wide picture.
    onGround: shownGround !== null && !shown,
    oldUnder: underSky !== null && underSky.ground === null ? underSky : null,
  };
}

/**
 * The ground plan's layers: the ground itself while the sky picture shows (`shown`);
 * else under the straight-down picture, or under your own in Compare, at the sky picture's place,
 * telling the roofs nothing of its own.
 */
function GroundPlanBand({
  ground,
  shown,
  scale,
  page,
  plan,
  light,
  onSharp,
  onAround,
  onPatch,
  told,
  over,
}: {
  ground: SkyGroundLaid | null;
  shown: boolean;
  scale: number;
  page: string;
  plan: GroundPlanShown;
  light: number;
  onSharp: (picture: GroundPicture | null) => void;
  onAround: (picture: GroundPicture | null) => void;
  onPatch: (picture: GroundPicture | null) => void;
  told: GroundTold;
  /** The solid part of the straight-down picture over it, in its own metres; `null` with none. */
  over: GroundBox | null;
}) {
  if (ground === null) return null;
  return (
    <group scale={[scale, 1, scale]}>
      <StudioSkyGround
        laid={ground}
        scale={scale}
        page={page}
        side={plan.room.groundSide}
        under={!shown}
        top={plan.top}
        small={plan.small}
        still={plan.still}
        light={light}
        onSharp={shown ? onSharp : NO_TOP}
        onAround={shown ? onAround : NO_TOP}
        onPatch={shown ? onPatch : NO_TOP}
        roofs={plan.roofs}
        onFailed={told.onFailed}
        onShownZooms={told.onShownZooms}
        loupe={told.loupe}
        over={over}
      />
    </group>
  );
}

/** What the ground plan's layers tell the page. */
export interface GroundTold {
  /** Google refused the wide picture: the studio falls back for this opening. */
  readonly onFailed: () => void;
  /** The zooms on screen past the wide picture's: Google's line follows them. */
  readonly onShownZooms: (zooms: readonly number[]) => void;
  /** The loupe's spot on the ground, in the scene's metres; `null` with no loupe. */
  readonly loupe: GroundPoint | null;
}

/** How the ground plan is drawn: the scene's size, the view, the device and Reduce Motion. */
interface GroundPlanShown {
  /** How big the scene is: the plain ground covers the site's reach. */
  readonly room: SceneRoom;
  /** The top view: only it loads the ground plan's tiles for the view. */
  readonly top: boolean;
  /** A device the scene treats as small: fewer tiles kept. */
  readonly small: boolean;
  /** Reduce Motion: tiles show at once. */
  readonly still: boolean;
  /** The standing roofs' ground, in the scene's metres: the 3D roof patch lies round them. */
  readonly roofs: GroundBox | null;
}

export const StudioGround = memo(function StudioGround({
  picture,
  pictureScale,
  palette,
  hidden,
  dim = false,
  onSharp,
  onAround,
  onOwnTop,
  onPatch,
  shift,
  under,
  see,
  underScale,
  glide,
  plan,
  told,
}: {
  plan: GroundPlanShown;
  told: GroundTold;
  /** A move made at once glides the photo there; a drag, or reduced motion, lands at once. */
  glide: boolean;
  picture: StudioPicture;
  pictureScale: number;
  /**
   * The straight-down picture moved by the line-up, east and north, at its true size; `null`: the
   * picture lies at its own place.
   */
  shift: { readonly east: number; readonly north: number } | null;
  /** Compare: the sky picture the roofs were drawn on, under the photo; `null` with none. */
  under: StudioPicture | null;
  /** How much of the photo shows over it: 1 the photo alone. */
  see: number;
  /** The design's own stretch, which the sky picture under the photo keeps. */
  underScale: number;
  palette: ThemePalette;
  hidden: boolean;
  /** LiDAR on, its scan on its way: the picture stays, dim on the dark stage (L12). */
  dim?: boolean;
  onSharp: (picture: GroundPicture | null) => void;
  onAround: (picture: GroundPicture | null) => void;
  onOwnTop: (top: RoofTopPicture | null) => void;
  /** Told the ground plan's 3D roof patch once built; `null` while not, or outside 3D. */
  onPatch: (picture: GroundPicture | null) => void;
}) {
  // The bare ground takes the hour's tint as a picture does (`GroundTint`).
  const bare = useGroundTinted(palette['canvas-sunken']);
  const { room } = plan;
  const grounds = groundsOf(picture, under);
  const groundShown = grounds.shown;
  const light = dim ? WAITING_LIGHT : 1;
  return (
    <group name="ground" visible={!hidden}>
      <GroundPlanBand
        ground={grounds.band}
        shown={groundShown}
        scale={underScale}
        page={palette.canvas}
        plan={plan}
        light={light}
        onSharp={onSharp}
        onAround={onAround}
        onPatch={onPatch}
        told={told}
        // No tile is asked under the straight-down picture's solid part: it hides the ground.
        over={
          picture.kind === 'sky' && grounds.onGround
            ? scaledBox(clearOf(picture.laid.pieces), 1 / underScale)
            : null
        }
      />
      {groundShown ? null : picture.kind === 'sky' ? (
        // The first true length stretches the picture about the pin with every roof on it; the
        // straight-down picture, true already, is moved by the line-up instead.
        <StudioGroundShift shift={shift} glide={glide}>
          <group scale={[pictureScale, 1, pictureScale]}>
            <StudioPictureGround
              pieces={picture.laid.pieces}
              around={picture.laid.around}
              strip={picture.laid.creditStrip}
              page={palette.canvas}
              onSharp={onSharp}
              onAround={onAround}
              opacity={under === null ? 1 : see}
              light={light}
              side={room.groundSide}
              onGround={grounds.onGround}
            />
          </group>
        </StudioGroundShift>
      ) : (
        <mesh rotation-x={-Math.PI / 2}>
          <planeGeometry args={[room.groundSide, room.groundSide]} />
          <meshBasicMaterial ref={bare} toneMapped={false} />
        </mesh>
      )}
      {grounds.oldUnder !== null ? (
        // Compare: the sky picture under the photo, which tells the roofs nothing of its own.
        <group scale={[underScale, 1, underScale]}>
          <StudioPictureGround
            pieces={grounds.oldUnder.laid.pieces}
            around={grounds.oldUnder.laid.around}
            strip={grounds.oldUnder.laid.creditStrip}
            page={palette.canvas}
            onSharp={NO_TOP}
            onAround={NO_TOP}
            under
            side={room.groundSide}
          />
        </group>
      ) : null}
      {picture.kind === 'own' ? (
        <StudioOwnGround picture={picture} plaster={palette['scene-wall']} onTop={onOwnTop} />
      ) : null}
      {/* No picture: the grid is the ground. Your own picture lies on it, and it shows round it. */}
      {picture.kind === 'none' || picture.kind === 'own' ? (
        <Grid
          position={[0, GRID_LIFT_M, 0]}
          cellSize={1}
          sectionSize={5}
          cellThickness={0.6}
          sectionThickness={1}
          cellColor={palette['line-soft']}
          sectionColor={palette['line-strong']}
          fadeDistance={160}
          fadeStrength={1.5}
          infiniteGrid
        />
      ) : null}
    </group>
  );
});
