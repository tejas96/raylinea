'use client';
import type { EngineerLooked, StudioScreen } from '@raylinea/data/react';
import { useState } from 'react';
import type { GroundBox } from '../components/camera-poses';
import type { SteelSplitFrame } from './use-steel-split-frame';

interface Held {
  readonly ask: object;
  readonly frame: SteelSplitFrame | null;
}

/** A box round ground points, each grown by `reachM`; `null` with none. */
function boxOf(
  points: readonly { readonly east: number; readonly north: number }[],
  reachM: number,
): GroundBox | null {
  if (points.length === 0) return null;
  const easts = points.map((at) => at.east);
  const norths = points.map((at) => at.north);
  return {
    west: Math.min(...easts) - reachM,
    east: Math.max(...easts) + reachM,
    south: Math.min(...norths) - reachM,
    north: Math.max(...norths) + reachM,
  };
}

/** The place a line of the engineer's list names: its rows' panels, its walkway, or every roof. */
function frameOf(studio: StudioScreen, looked: EngineerLooked): SteelSplitFrame | null {
  const { levels } = studio.scene;
  const topOf = (roof: string) => {
    const index = studio.document?.roofs.findIndex((one) => one.id === roof) ?? -1;
    return levels[index]?.topM ?? 0;
  };
  const { rows, walk, ask } = looked;
  if (rows !== null) {
    const shown = studio.panelsDrawn.rows.filter((row) => rows.includes(row.id));
    const panels = shown.flatMap((row) => row.model.panels.map((panel) => panel.at));
    const reachM = Math.max(0, ...shown.map((row) => Math.max(row.size.alongM, row.size.upM) / 2));
    const box = boxOf(panels, reachM);
    const upM = Math.max(0, ...panels.map((at) => at.up));
    return box === null ? null : { ask, box, upM };
  }
  if (walk !== null) {
    const box = boxOf(walk.line, walk.widthM.metres / 2);
    return box === null ? null : { ask, box, upM: topOf(walk.on) };
  }
  const corners = studio.shown?.roofs.flatMap((roof) => roof.corners) ?? [];
  const box = boxOf(corners, 0);
  return box === null ? null : { ask, box, upM: Math.max(0, ...levels.map((one) => one.topM)) };
}

/**
 * A line of the engineer's list tapped flies the camera to its place: a frame's
 * rows, a walkway, or the roofs' tops for a fact of the whole place — each tap once, the list kept
 * open. The frame stands after the list closes, so an older frame never flies the view back; it goes
 * with the step.
 */
export function useSteelEngineerFrame(studio: StudioScreen): SteelSplitFrame | null {
  const here = studio.step === 'structure';
  const looked = here ? (studio.steel.engineer?.looked ?? null) : null;
  const [held, setHeld] = useState<Held | null>(null);
  if (looked !== null && held?.ask !== looked.ask) {
    setHeld({ ask: looked.ask, frame: frameOf(studio, looked) });
  } else if (!here && held !== null) {
    setHeld(null);
  }
  return held?.frame ?? null;
}
