'use client';
import { type StudioScreen, useSteadyStudio, useSunlessStudio } from '@raylinea/data/react';
import { type RefObject, useCallback, useMemo } from 'react';
import type { SceneFit } from '../components/camera-poses';
import type { Reveal } from '../components/camera-reveal';
import type { StudioDrive } from '../components/StudioCameraRig';
import type { ToolsStudio } from '../components/StudioStepTools';

/** A finger's half-width on the screen: a side or a ridge this near a tap is the one tapped. */
const FINGER_PX = 22;

/**
 * The studio cut into the slices its parts show: each the same object while nothing in it changed, so a part kept from rendering by its
 * props renders only when what it shows moves. Each slice lists every field it reads, and the
 * dependency check holds the list whole.
 */
export function useStudioSlices(
  studio: StudioScreen,
  phoneFoot: boolean,
  drive: RefObject<StudioDrive | null>,
) {
  const { focus, moves, bar, lidar, sunBar, magnet, pencil, panel, objects, units, measure } =
    studio;
  const { panels, step } = studio;
  const addLeg = studio.steel.legs.add;
  // All steel (`E11`) on the laptop's left bar, while rows have steel.
  const steelRows = studio.steel.hand.rowsCount;
  const allSteel = studio.steel.hand.moves.openRows;
  const allSteelOpen = step === 'structure' && studio.steel.foot?.kind === 'rows';
  // Yes-or-no facts, not the objects they are read from: a hover moves the bar, a slide the sun.
  const roofPicked = bar?.kind === 'roofs' && bar.picked !== null;
  const sunOpen = sunBar.view !== null;
  const parts = useMemo(() => focus(phoneFoot), [focus, phoneFoot]);
  const tools = useMemo<ToolsStudio>(
    () => ({
      moves,
      lidar,
      magnet,
      pencil,
      panel,
      roofPicked,
      sunOpen,
      objects,
      panels,
      units,
      measure,
      step,
      addLeg,
      steelRows,
      allSteel,
      allSteelOpen,
    }),
    [
      moves,
      lidar,
      magnet,
      pencil,
      panel,
      roofPicked,
      sunOpen,
      objects,
      panels,
      units,
      measure,
      step,
      addLeg,
      steelRows,
      allSteel,
      allSteelOpen,
    ],
  );
  const zoomIn = useCallback(() => drive.current?.zoomIn(), [drive]);
  const zoomOut = useCallback(() => drive.current?.zoomOut(), [drive]);
  const whole = useCallback(() => drive.current?.whole(), [drive]);
  // Where a finger on the map stands on the ground at a height, and a finger's width beside it.
  const besideAt = useCallback(
    (x: number, y: number, heightM: number) =>
      drive.current?.groundAt(x + FINGER_PX, y, heightM) ?? null,
    [drive],
  );
  const fingerAt = useCallback(
    (x: number, y: number) => ({
      here: drive.current?.groundAt(x, y, 0) ?? null,
      beside: besideAt(x, y, 0),
    }),
    [drive, besideAt],
  );
  // What a height in hand does not move: the head, the bar and LiDAR's parts take only this.
  const steady = useSteadyStudio(studio);
  // What the roofs' marks and pins take: a sun slide leaves them be.
  const sunless = useSunlessStudio(studio);
  return {
    parts,
    tools,
    steady,
    sunless,
    noWall: noWallOf(studio),
    zoomIn,
    zoomOut,
    whole,
    fingerAt,
    besideAt,
  };
}

/** Why the picked roof has no parapet where another roof takes its side; `null` with none picked. */
function noWallOf(studio: StudioScreen) {
  const { bar } = studio;
  const picked = bar?.kind === 'roofs' ? bar.picked : null;
  return picked === null ? null : (studio.topMarks[picked]?.noWall ?? null);
}

/**
 * What the camera frames: a landed picture's own box while its landing is the newest frame, else
 * the roofs, looked at the open roof's top — the same object while the frame stays.
 */
export function useSceneFit(studio: StudioScreen, frameOn: object | null): SceneFit | null {
  const { landed } = studio.own;
  const { fit, fitUpM } = studio;
  const landing = frameOn === landed && landed !== null;
  return useMemo(() => {
    if (landing) return landed?.box ?? null;
    return fit === null ? null : { ...fit, upM: fitUpM };
  }, [landing, landed, fit, fitUpM]);
}

/**
 * A roof just closed, or the roof whose sheet came up, for the camera to keep in view
 * (`camera-reveal.ts`): its own box, at the height the roofs are framed at; `null` with none. A
 * sheet opened by a tap on the model picks no roof in the step: its roof is the sheet's own.
 */
export function useReveal(studio: StudioScreen, closed: object | null): Reveal | null {
  const roof =
    studio.roofSheet?.roof ?? (studio.roofStep.kind === 'idle' ? studio.roofStep.roof : null);
  const corners = roof === null ? null : (studio.shown?.roofs[roof]?.corners ?? null);
  const upM = studio.fitUpM;
  return useMemo(() => {
    if (closed === null || corners === null || corners.length === 0) return null;
    const easts = corners.map((corner) => corner.east);
    const norths = corners.map((corner) => corner.north);
    const box = {
      west: Math.min(...easts),
      east: Math.max(...easts),
      south: Math.min(...norths),
      north: Math.max(...norths),
    };
    return { on: closed, box, upM };
  }, [closed, corners, upM]);
}

/**
 * What a frame the page asks for fits, and the roof it keeps in view by the smallest move: a roof
 * just closed, or one whose sheet came up (`keeps`) — the zoom and the angle stay the person's.
 */
export function useFrameFit(
  studio: StudioScreen,
  frameOn: object | null,
  keeps: readonly (object | null)[],
): readonly [SceneFit | null, Reveal | null] {
  const kept = frameOn !== null && keeps.includes(frameOn) ? frameOn : null;
  return [useSceneFit(studio, frameOn), useReveal(studio, kept)];
}
