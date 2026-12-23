'use client';
import { groundCreditOf, type SkyGroundLaid, type StudioScreen } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { memo, type RefObject, useMemo, useState } from 'react';
import type { StudioDrive } from './StudioCameraRig';
import type { GroundTold } from './StudioSceneGround';

/** The loupe's spot is told to the ground in steps this long: its tiles change only when it moves on. */
const LOUPE_STEP_M = 10;

/** Google's logo file (its attribution assets, drawn at 4×): white with a dark outline, for a busy map. */
const LOGO = '/studio/google-maps-logo.png';
/** The logo file's own size, in CSS pixels; it is drawn 16 to 19 px tall (Google's rule). */
const LOGO_WIDTH = 105;
const LOGO_HEIGHT = 22;

/**
 * Google's credit on the map (the owner's pick B of 11 Dec 2026, Google's own place):
 * its logo and its imagery line for what shows, in full, at the map's bottom right beside the zoom
 * buttons — never under the foot's bar or the picture chip. The line follows the zooms on screen.
 * Only on the ground plan: today's fallback picture keeps its credit in the picture panel.
 */
export const StudioGoogleCredit = memo(function StudioGoogleCredit({
  ground,
  zooms,
  words,
}: {
  ground: SkyGroundLaid | null;
  /** The zooms on screen past the wide picture's (`StudioSkyGround`). */
  zooms: readonly number[];
  words: StudioCanvasWords;
}) {
  if (ground === null) return null;
  const line = groundCreditOf(ground, zooms);
  return (
    <p className="hg-studio-credit">
      <span className="hg-studio-credit-line">{line}</span>
      {/* biome-ignore lint/performance/noImgElement: Google's own logo file, drawn at its own size */}
      <img
        className="hg-studio-credit-logo"
        src={LOGO}
        alt={words.googleMaps}
        width={LOGO_WIDTH}
        height={LOGO_HEIGHT}
      />
    </p>
  );
});

/**
 * Google's credit for the canvas: the part beside the zoom buttons, and what the page and the
 * ground plan's layers tell each other — the zooms on screen, which Google's line follows; a
 * refused wide picture, which falls back to today's sky picture for this opening; and the loupe's
 * spot, whose tiles load one zoom sharper.
 */
export function useGoogleCredit(
  studio: StudioScreen,
  words: StudioCanvasWords,
  aim: { readonly x: number; readonly y: number } | null,
  drive: RefObject<StudioDrive | null>,
) {
  const [zooms, setZooms] = useState<readonly number[]>([]);
  // The loupe's spot on the ground: the 4 tiles round it load one zoom sharper (it magnifies).
  const spot = aim === null ? null : (drive.current?.groundAt(aim.x, aim.y, 0) ?? null);
  const step = (metres: number) => Math.round(metres / LOUPE_STEP_M) * LOUPE_STEP_M;
  const loupeEast = spot === null ? null : step(spot.east);
  const loupeNorth = spot === null ? null : step(spot.north);
  const loupe = useMemo<GroundPoint | null>(
    () =>
      loupeEast === null || loupeNorth === null ? null : { east: loupeEast, north: loupeNorth },
    [loupeEast, loupeNorth],
  );
  // The plan's layers show under your own picture in Compare too: their credit shows with them.
  const { picture } = studio;
  const under = studio.lineUp.under;
  const ground =
    (picture.kind === 'sky' ? picture.ground : null) ??
    (under?.kind === 'sky' ? under.ground : null);
  const credit = useMemo(
    () => <StudioGoogleCredit ground={ground} zooms={zooms} words={words} />,
    [ground, zooms, words],
  );
  const { refuseGround } = studio;
  const told = useMemo<GroundTold>(
    () => ({ onFailed: refuseGround, onShownZooms: setZooms, loupe }),
    [refuseGround, loupe],
  );
  return { credit, told };
}
