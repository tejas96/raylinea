'use client';
import {
  type DeviceHints,
  MOVING_FRAME_MAX_MS,
  SCENE_DETAIL_LOOK,
  type SceneDetail,
  type SceneDetailLook,
  sceneDetailHeard,
  sceneDetailStart,
} from '@raylinea/domain';
import { useEffect, useRef, useState } from 'react';

/** How much detail the 3D view draws now, and how it hears each frame it draws. */
export interface SceneDetailView {
  readonly detail: SceneDetail;
  readonly look: SceneDetailLook;
  /**
   * The view has come to rest once since it opened, so its frames are judged from here on. A
   * loop that asks for frames of its own (the models' motion) starts only now: begun during the
   * opening flight, it would leave no rest and nothing would ever be judged.
   */
  readonly rested: boolean;
  /** A frame drawn, and how many milliseconds it held the screen until the next could be drawn. */
  frameDrawn(heldMs: number): void;
}

/**
 * The 3D view's detail: it opens as the device's hints say, and each run of
 * slow frames while it moves takes it a step lower, for as long as the view is open. The rule is
 * the domain's; the platform hands in its hints and its frames. Only a new detail draws again.
 * A view that draws no frame for a moving frame's length has rested, though no frame says so.
 */
export function useSceneDetail(hints: DeviceHints): SceneDetailView {
  const heard = useRef(sceneDetailStart(hints));
  const [detail, setDetail] = useState<SceneDetail>(heard.current.detail);
  const [rested, setRested] = useState(false);
  const quiet = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (quiet.current !== null) clearTimeout(quiet.current);
    },
    [],
  );
  // Told once: a state set on every frame renders the scene again on some devices, and that
  // render asks for the next frame, so the view would never rest.
  const rest = () => {
    if (quiet.current !== null) clearTimeout(quiet.current);
    quiet.current = null;
    heard.current = { ...heard.current, rested: true };
    setRested(true);
  };
  return {
    detail,
    look: SCENE_DETAIL_LOOK[detail],
    rested,
    frameDrawn: (heldMs) => {
      const wasRested = heard.current.rested;
      const next = sceneDetailHeard(heard.current, heldMs);
      heard.current = next;
      if (next.detail !== detail) setDetail(next.detail);
      if (wasRested) return;
      if (next.rested) {
        rest();
        return;
      }
      if (quiet.current !== null) clearTimeout(quiet.current);
      quiet.current = setTimeout(rest, MOVING_FRAME_MAX_MS);
    },
  };
}
