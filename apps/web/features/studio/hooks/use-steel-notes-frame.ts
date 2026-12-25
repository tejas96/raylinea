'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useMemo, useState } from 'react';
import type { Reveal } from '../components/camera-reveal';
import type { SteelSplitFrame } from './use-steel-split-frame';

interface Held {
  readonly ask: object;
  readonly open: boolean;
}

/**
 * The roofs' tops framed above what is read at the foot: the notes (`M22`), All facts
 * (`W08`) and the engineer's list (`E25`); and Rain (`W05`), whose arrows and drains lie on the floors
 * and whose drains are set by a tap there. As a list opens, the roofs' tops come whole into the room over it by the smallest move, the person's
 * zoom kept where they fit (`reveal`); Rain frames them close itself (`frame`). Never the whole
 * building down to its foot, which left the house tiny. Each opening asks once; the ask stands after
 * they close, so an older frame never flies the view back; it goes with the step.
 */
function useRoofTopsFrame(
  studio: StudioScreen,
  shown: boolean,
): {
  readonly frame: SteelSplitFrame | null;
  readonly reveal: Reveal | null;
} {
  const here = studio.step === 'structure';
  const open = here && shown;
  const [held, setHeld] = useState<Held | null>(null);
  if (open && held?.open !== true) setHeld({ ask: {}, open: true });
  else if (!open && held?.open === true) setHeld({ ask: held.ask, open: false });
  else if (!here && held !== null) setHeld(null);
  const roofs = studio.shown?.roofs;
  const { levels } = studio.scene;
  const ask = held?.ask ?? null;
  const frame = useMemo(() => {
    const corners = roofs?.flatMap((roof) => roof.corners) ?? [];
    if (ask === null || corners.length === 0) return null;
    const easts = corners.map((corner) => corner.east);
    const norths = corners.map((corner) => corner.north);
    const box = {
      west: Math.min(...easts),
      east: Math.max(...easts),
      south: Math.min(...norths),
      north: Math.max(...norths),
    };
    return { ask, box, upM: Math.max(0, ...levels.map((level) => level.topM)) };
  }, [ask, roofs, levels]);
  const reveal = useMemo(
    () => (frame === null ? null : { on: frame.ask, box: frame.box, upM: frame.upM }),
    [frame],
  );
  return { frame, reveal };
}

/** What is read under the roofs: the notes, All facts, the engineer's list, the points with no rib. */
export const steelListShown = (studio: StudioScreen): boolean =>
  studio.step === 'structure' &&
  (studio.steel.foot?.kind === 'notes' ||
    studio.steel.foot?.kind === 'engineer' ||
    studio.steel.foot?.kind === 'ribs' ||
    studio.steel.weather?.on === 'all');

export const useSteelListFrame = (studio: StudioScreen) =>
  useRoofTopsFrame(studio, steelListShown(studio));

/** Rain, its arrows and drains on the floors, and a tap there for a drain. */
export const steelRainShown = (studio: StudioScreen): boolean =>
  studio.step === 'structure' && studio.steel.weather?.on === 'rain';

export const useSteelRainFrame = (studio: StudioScreen) =>
  useRoofTopsFrame(studio, steelRainShown(studio));
