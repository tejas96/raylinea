'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { ZoomEnds } from '@raylinea/domain';
import { type RefObject, useCallback, useMemo, useRef, useState } from 'react';
import type { StudioCompassHandle } from '../components/StudioCompass';
import { useFocusKept } from './use-focus-kept';

const NO_END: ZoomEnds = { nearest: false, farthest: false };

/**
 * What the canvas hands the scene that the scene only calls or shows: the same each render, so the
 * scene's parts are not drawn again for a new handler. Each turn the scene tells is noted for
 * LiDAR's arrows and turns the compass; a zoom limit reached or left greys the zoom pill's button;
 * the map takes the focus back from the bar.
 */
export function useSceneTold(
  noteTurn: (turn: number) => void,
  noSceneWords: TranslatedText,
  /** The map, which takes the focus back when the bar lets it go. */
  map: RefObject<HTMLDivElement | null>,
) {
  /** The compass, which the camera turns by writing to it, never a render. */
  const compass = useRef<StudioCompassHandle>(null);
  /** Which end of its zoom the camera stands at: told only when one is reached or left. */
  const [zoomEnds, onZoomEnds] = useState<ZoomEnds>(NO_END);
  const onTurn = useCallback(
    (turn: number) => {
      noteTurn(turn);
      compass.current?.turn(turn);
    },
    [noteTurn],
  );
  const noScene = useMemo(
    () => <p className="hg-studio-no-scene">{noSceneWords}</p>,
    [noSceneWords],
  );
  const toMap = useCallback(() => map.current?.focus(), [map]);
  useFocusKept(map, toMap);
  return { compass, zoomEnds, onTurn, onZoomEnds, noScene, toMap };
}
