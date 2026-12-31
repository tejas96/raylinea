'use client';
import type { StudioView, ViewLoad, ViewMeeting } from '@raylinea/domain';
// biome-ignore lint/plugin: the web's three.js camera alone carries out its own poses; the phone opens the studio in its web view
import { viewMeeting } from '@raylinea/domain';
import type CameraControlsImpl from 'camera-controls';
import { type RefObject, useEffect, useRef } from 'react';
import type { OwnView } from './use-own-view';

/**
 * How the camera meets a view (A6 c): the first view is set at once, a view picked is flown to, and
 * the bars first measured or the picture first in fit it once more — only while the view is not the
 * person's own (`viewMeeting`, `OwnView`). `posed` is `null` before the first view.
 */
export function useViewMeeting(
  controls: RefObject<CameraControlsImpl | null>,
  now: ViewLoad<StudioView>,
  ownView: OwnView,
  meet: (rig: CameraControlsImpl, meeting: Exclude<ViewMeeting, 'keep'>) => void,
) {
  const posed = useRef<ViewLoad<StudioView> | null>(null);
  const { view, measured, pictured } = now;
  useEffect(() => {
    const rig = controls.current;
    if (rig === null) return;
    const was = posed.current;
    const meeting = viewMeeting(was, { view, measured, pictured }, ownView.now());
    // What has arrived stays arrived for the view, so each fits it once at most.
    posed.current =
      was === null || was.view !== view
        ? { view, measured, pictured }
        : { view, measured: was.measured || measured, pictured: was.pictured || pictured };
    if (meeting === 'keep') return;
    meet(rig, meeting);
  });
  return posed;
}
