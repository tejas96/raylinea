import type { RoofStepState } from '@raylinea/domain';
import { useEffect, useMemo, useRef } from 'react';
import type { CameraAsked } from '../components/camera-reveal';

/**
 * Drawing a roof's faces by hand asks the camera to frame that roof:
 * again once the room between the bars is measured, as the sheet it came from stood taller
 * than the pill. `null` while no face is drawn.
 */
export function useFacesFrame(
  step: RoofStepState,
  room: { readonly bottom: number },
): CameraAsked | null {
  const roof = step.kind === 'drawing' ? (step.faces ?? null) : null;
  const framed = useRef<typeof roof>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new room asks again
  const ask = useMemo((): CameraAsked | null => {
    if (roof === null) return null;
    // The drawing begins at its roof; each room measured after it only makes room.
    return { on: {}, kind: framed.current === roof ? 'room' : 'goes' };
  }, [roof, room.bottom]);
  useEffect(() => {
    framed.current = roof;
  }, [roof]);
  return ask;
}
