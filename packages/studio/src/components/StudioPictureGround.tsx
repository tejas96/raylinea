'use client';
import type { SkyPicturePiece } from '@raylinea/contracts';
import type { GroundBox } from '@raylinea/domain';
import { useEffect, useState } from 'react';
import { groundPictureOf } from './ground-picture-build';
import { useGroundTinted } from './ground-tint';
import { GroundLayer, type GroundPicture } from './StudioGroundLayer';

/**
 * The order the ground's three layers are drawn in, before anything else in the scene: the plain
 * ground, the softer picture, the sharp one. They lie flat on the ground and are laid by this order
 * alone, never by depth: a kilometre up a centimetre of depth is a step or two, and a phone's
 * graphics chip let the plain ground flash through the picture while the camera moved.
 */
const LAYER_ORDER = { ground: -3, around: -2, sharp: -1 } as const;

/** A layer as built: its picture, not yet, or `failed` where none of its pieces decoded. */
type Built = GroundPicture | 'failed' | null;
const pictureIn = (built: Built): GroundPicture | null => (built === 'failed' ? null : built);

/** One layer of picture, built in the browser and given back when its pieces change or it leaves. */
function useGroundPicture(
  pieces: readonly SkyPicturePiece[],
  page: string,
  over: boolean,
  strip: number,
  square: GroundBox | null = null,
): Built {
  const [ground, setGround] = useState<Built>(null);
  useEffect(() => {
    if (pieces.length === 0) {
      setGround(null);
      return;
    }
    let live = true;
    let made: GroundPicture | null = null;
    void groundPictureOf(pieces, page, over, strip, square).then((built) => {
      made = built;
      if (live) setGround(built ?? 'failed');
      else built?.texture.dispose();
    });
    return () => {
      live = false;
      made?.texture.dispose();
    };
  }, [pieces, page, over, strip, square]);
  return ground;
}

const NO_PIECES: readonly SkyPicturePiece[] = [];

/**
 * The softer picture round the sharp one, faded into the plain ground — or, `pageRound` (the
 * ground plan's top view), cut to its `square` and ending sharp on the page. Each is built the
 * first time it shows and then kept, so a change of view builds nothing again; while one is
 * built, the other shows.
 */
function useOuterPicture(
  around: readonly SkyPicturePiece[],
  page: string,
  strip: number,
  square: GroundBox | null,
): GroundPicture | null {
  const pageRound = square !== null;
  const [shown, setShown] = useState({ faded: !pageRound, sharp: pageRound });
  useEffect(() => {
    setShown((was) => {
      if (pageRound) return was.sharp ? was : { ...was, sharp: true };
      return was.faded ? was : { ...was, faded: true };
    });
  }, [pageRound]);
  // The square is kept once the top view gave one: the sharp copy is not built again in 3D.
  const [kept, setKept] = useState(square);
  useEffect(() => {
    if (square !== null) setKept(square);
  }, [square]);
  const cut = square ?? kept;
  const faded = pictureIn(useGroundPicture(shown.faded ? around : NO_PIECES, page, false, strip));
  const sharp = pictureIn(
    useGroundPicture(shown.sharp && cut !== null ? around : NO_PIECES, page, false, strip, cut),
  );
  return pageRound ? (sharp ?? faded) : (faded ?? sharp);
}

/** How many draw-order places one picture's three layers take. */
const LAYERS = 3;

/**
 * The draw order of a picture's sharp layer: the ground plan's tiles are drawn just after it, each
 * zoom over the coarser ones (`StudioGroundTiles`). Laid under another picture, it is drawn first.
 */
export const sharpOrderOf = (under: boolean): number => LAYER_ORDER.sharp - (under ? LAYERS : 0);

/**
 * The sky picture on the site's ground, at its place in metres from the pin: the softer picture
 * round it, the sharp one over it fading into it, and the ground beyond both. A photograph holds its
 * own light, so it is drawn as it is — its true colours, untouched by the scene's light or tone.
 */
export function StudioPictureGround({
  pieces,
  around,
  strip,
  page,
  onSharp,
  opacity = 1,
  light = 1,
  under: lower = false,
  onAround,
  side,
  seeThrough = false,
  onGround = false,
  onFailed,
  pageRound = null,
}: {
  /** The plain ground's side under the picture, in metres: it covers the site's reach. */
  side: number;
  /**
   * The ground plan's wide picture: its edge fades see-through, into the wider
   * picture once it shows, else into the plain ground.
   */
  seeThrough?: boolean;
  /**
   * Laid over the ground plan's layers (the straight-down picture): its edge fades into them and
   * it lays no plain ground of its own.
   */
  onGround?: boolean;
  /** Told when its pieces were given and none of them decoded (Google refused the picture). */
  onFailed?: () => void;
  /**
   * The ground plan's top view: the square the camera keeps to (`groundRoomOf`). The softer
   * picture round the sharp one is cut to it, its edge sharp, never faded, and the page lies round
   * it, with no plain ground — the top view shows the whole square as it is, as Reslink's does.
   * `null` elsewhere: in 3D its edge fades into the plain ground, which a low camera sees.
   */
  pageRound?: GroundBox | null;
  /** How much of the picture shows: under 1, the picture below it shows through (Compare). */
  opacity?: number;
  /** How bright it is drawn, still solid: under 1 darker (LiDAR's wait, on its dark stage). */
  light?: number;
  /** Laid under another picture, drawn before it (Compare's sky picture). */
  under?: boolean;
  pieces: readonly SkyPicturePiece[];
  /** The softer picture round the sharp one; empty where there is none. */
  around: readonly SkyPicturePiece[];
  /** The share of each image's foot that carries the provider's credit, cut off. */
  strip: number;
  /** The page's colour, which the ground beyond the picture leans to. */
  page: string;
  /** Told the sharp picture once it is laid, so a roof's top can wear the ground under it. */
  onSharp: (picture: GroundPicture | null) => void;
  /** Told the softer picture once its layer is built; `null` while it is not, or with none. */
  onAround: (picture: GroundPicture | null) => void;
}) {
  const ringed = around.length > 0;
  const outer = useOuterPicture(around, page, strip, pageRound);
  const built = useGroundPicture(pieces, page, ringed || seeThrough || onGround, strip);
  const failed = built === 'failed';
  const sharp = pictureIn(built);
  useEffect(() => {
    if (failed) onFailed?.();
  }, [failed, onFailed]);
  useEffect(() => {
    onSharp(sharp);
    return () => onSharp(null);
  }, [sharp, onSharp]);
  const laidAround = ringed ? outer : null;
  useEffect(() => {
    onAround(laidAround);
    return () => onAround(null);
  }, [laidAround, onAround]);
  // The plain ground lies under the surround, or under the sharp picture while the surround is not
  // built — or never is: the sharp picture's see-through edge never shows the bare stage.
  const under = onGround ? null : ((ringed ? outer : null) ?? sharp);
  // The plain ground takes the hour's tint as the picture does (`GroundTint`).
  const surround = useGroundTinted(under?.edge ?? 1);
  if (sharp === null && under === null) return null;
  // A picture laid under another is drawn first, in its own three places.
  const at = (order: number) => order - (lower ? LAYERS : 0);
  return (
    <>
      {/* Seen through, the picture under it is the ground beyond: it lays none of its own. Dimmed
          on LiDAR's dark stage, the stage is the ground beyond; in the ground plan's top view, the
          page. */}
      {under === null || opacity < 1 || light < 1 || pageRound !== null ? null : (
        <mesh rotation-x={-Math.PI / 2} renderOrder={at(LAYER_ORDER.ground)}>
          <planeGeometry args={[side, side]} />
          <meshBasicMaterial
            ref={surround}
            toneMapped={false}
            depthTest={false}
            depthWrite={false}
          />
        </mesh>
      )}
      {ringed && outer !== null ? (
        <GroundLayer
          ground={outer}
          order={at(LAYER_ORDER.around)}
          opacity={opacity}
          light={light}
        />
      ) : null}
      {sharp === null ? null : (
        <GroundLayer ground={sharp} order={at(LAYER_ORDER.sharp)} opacity={opacity} light={light} />
      )}
    </>
  );
}
