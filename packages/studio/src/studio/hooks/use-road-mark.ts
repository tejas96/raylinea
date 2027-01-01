'use client';
import { type RoadScreen, roadCameraOnDesign } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { type RefObject, useMemo } from 'react';
import type { StudioDrive } from '../components/StudioCameraRig';
import type { RoadMarkShown } from '../components/StudioRoadMark';
import type { StreetViewer } from './use-street-viewer';

/**
 * The street photo's camera as the design shows it (`StudioRoadMark`): where the photo stands on
 * the picture shown, and what a drag of it asks of the provider's viewer. `null` while no photo
 * shows, and while the road view is closed. The same object while the photo stays, so the scene draws nothing again for a turn.
 */
export function useRoadMark(
  road: RoadScreen,
  viewer: StreetViewer,
  words: StudioCanvasWords,
  drive: RefObject<StudioDrive | null>,
): RoadMarkShown | null {
  const { photo, drawnShift, toCoordinate } = road;
  const { coneHalfDeg } = road.draw;
  const { open } = road.view;
  const grips = open === 'beside';
  const { roadCamera, roadCameraTurn } = words;
  return useMemo(() => {
    // The photos are kept for the next opening; their camera shows only while the road view does.
    const at = roadCameraOnDesign({ photo, drawnShift });
    if (at === null || open === 'closed') return null;
    return {
      at,
      look: viewer.look,
      coneHalfDeg,
      grips,
      labels: { move: roadCamera, turn: roadCameraTurn },
      onMove: (clientX, clientY) => {
        const dropped = drive.current?.groundAt(clientX, clientY, 0) ?? null;
        if (dropped === null) return;
        viewer.moveTo(
          toCoordinate({
            east: dropped.east + drawnShift.east,
            north: dropped.north + drawnShift.north,
          }),
        );
      },
      onTurn: viewer.turnTo,
    };
  }, [
    photo,
    open,
    drawnShift,
    toCoordinate,
    coneHalfDeg,
    grips,
    viewer,
    roadCamera,
    roadCameraTurn,
    drive,
  ]);
}
