'use client';
import type { WheelReading, WheelUnit } from '@raylinea/domain';
// biome-ignore lint/plugin: the web's three.js camera alone reads its own wheel; the phone opens the studio in its web view
import { wheelReading, wheelZoomFactor } from '@raylinea/domain';
import type CameraControlsImpl from 'camera-controls';
import { type RefObject, useEffect } from 'react';
import type { CameraGrip } from '../components/camera-grip';
import { groundPerPixel } from '../components/camera-limits';

/** Wheel events closer together than this belong to one gesture, which keeps its first reading. */
const GESTURE_GAP_MS = 200;

/** Reads a wheel: one gesture keeps its first reading, so a sideways swipe's tail never turns into a zoom. */
export function gestureReader(): (event: WheelEvent) => WheelReading {
  let last: { readonly reading: WheelReading; readonly at: number } | null = null;
  return (event) => {
    const goesOn = last !== null && event.timeStamp - last.at < GESTURE_GAP_MS;
    const reading = last !== null && goesOn ? last.reading : wheelReading(event);
    last = { reading, at: event.timeStamp };
    return reading;
  };
}

/** WebKit's pinch, which zooms the page unless held: the map's own pinch runs on pointer events (`use-camera-grip.ts`). */
export const WEBKIT_PINCH = ['gesturestart', 'gesturechange', 'gestureend'] as const;

/**
 * The page is already zoomed (a pinch from before the studio held it, which a browser keeps across
 * a reload): the next pinch is the browser's, so the person can pinch back out.
 */
const pageZoomed = () => (window.visualViewport?.scale ?? 1) > 1;

/** What a wheel event counts its step in. */
const UNIT_OF: Readonly<Record<number, WheelUnit>> = {
  [WheelEvent.DOM_DELTA_PIXEL]: 'pixel',
  [WheelEvent.DOM_DELTA_LINE]: 'line',
  [WheelEvent.DOM_DELTA_PAGE]: 'page',
};
export const wheelUnitOf = ({ deltaMode }: WheelEvent): WheelUnit => UNIT_OF[deltaMode] ?? 'pixel';

/** A paper or a drawing over the whole screen hears its own wheel, and its own pinch. */
const overWholeScreen = ({ target }: WheelEvent): boolean =>
  target instanceof Element && target.closest('.hg-paper-view') !== null;

/**
 * The wheel on the map, as a map works: a wheel zooms at the pointer — a mouse wheel, a smooth
 * wheel and a two-finger swipe up or down alike, by the same gentle step whatever the device, the
 * display's scale or the page's zoom makes of it (`wheelReading`, `wheelZoomFactor`); a pinch
 * (which a browser sends as a wheel with Ctrl held) zooms at the fingers; a swipe more sideways
 * than up or down moves the map. The zoom is the studio's own (`zoomAt`), inside the camera's
 * limits: the camera library would turn a pinch into a lens zoom its distance limits never see,
 * and counts a wheel's step by the system it runs on. A pinch anywhere on the studio — over a bar
 * or a button too — zooms the map, never the page: WebKit's own pinch (`gesture*`, Safari and the
 * phone's web view) is held as well.
 */
export function useStudioWheel(
  rig: RefObject<CameraControlsImpl | null>,
  map: HTMLElement | null,
  /** What the wheel points at is held at its place on the screen while the map zooms. */
  grip: CameraGrip,
  invalidate: () => void,
  /** The person moved the view: loading leaves it where they put it. */
  touched: () => void,
): void {
  useEffect(() => {
    // The whole studio, its bars and buttons over the map included: a pinch there is the map's.
    const host = map?.closest<HTMLElement>('.hg-studio');
    if (map === null || host == null) return;
    const readingFor = gestureReader();
    const zoomBy = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      touched();
      const factor = wheelZoomFactor(event.deltaY, wheelUnitOf(event));
      if (grip.zoomAt(event.clientX, event.clientY, factor)) invalidate();
    };
    /** A pinch zooms the map; on a zoomed page it is the browser's, and the camera never hears it. */
    const pinched = (event: WheelEvent) => {
      if (pageZoomed()) event.stopPropagation();
      else zoomBy(event);
    };
    /** A sideways swipe moves the map along the ground, inside the same limits: over the map only. */
    const panned = (event: WheelEvent, controls: CameraControlsImpl) => {
      if (event.target !== map) return;
      event.preventDefault();
      event.stopPropagation();
      touched();
      const metres = groundPerPixel(controls.distance, map.clientHeight);
      grip.moveBy(event.deltaX * metres, -event.deltaY * metres);
      invalidate();
    };
    const heard = (event: WheelEvent) => {
      const controls = rig.current;
      if (controls === null || overWholeScreen(event)) return;
      if (event.ctrlKey) pinched(event);
      else if (readingFor(event) === 'pan') panned(event, controls);
      // Over the map a wheel zooms it; over a bar or a sheet a wheel is that part's own scroll.
      else if (event.target === map) zoomBy(event);
    };
    const held = (event: Event) => {
      if (!pageZoomed()) event.preventDefault();
    };
    // On the studio, while the event comes down: before the camera library hears it.
    host.addEventListener('wheel', heard, { capture: true, passive: false });
    for (const kind of WEBKIT_PINCH) host.addEventListener(kind, held, { passive: false });
    return () => {
      host.removeEventListener('wheel', heard, { capture: true });
      for (const kind of WEBKIT_PINCH) host.removeEventListener(kind, held);
    };
  }, [rig, map, grip, invalidate, touched]);
}
