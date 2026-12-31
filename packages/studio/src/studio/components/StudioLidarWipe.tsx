'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { ShellGlyph } from '@raylinea/ui';
import { type PointerEvent, useLayoutEffect, useRef } from 'react';

/** What the line's tags keep off: the tools, the head's parts, the rows. */
const KEEP_OFF = [
  '.hg-studio-tools button',
  '.hg-lidar-head-start',
  '.hg-studio-compass',
  '.hg-sun-stands',
  '.hg-lidar-rows',
].join(', ');

/**
 * Compare's line on the page (the LiDAR board, frame 11; L33): across the view between
 * the head and the foot, "Drawn" left of it and "Scan" right of it at its top, and a grip low on it
 * that the pointer drags. The row's slider is its keyboard and screen-reader control. Its place is
 * the view's one value, written by ref as a custom property, so the line and the scene's split
 * never part; it moves by transform alone.
 */
export function StudioLidarWipe({
  studio,
  words,
  room,
}: {
  readonly studio: Pick<SteadyStudio, 'lidar' | 'view'>;
  readonly words: StudioCanvasWords;
  /** The room the head and the foot take, in CSS pixels: the line runs between them. */
  readonly room: { readonly top: number; readonly bottom: number };
}) {
  const line = useRef<HTMLDivElement>(null);
  const { lidar } = studio;
  const share = lidar.view.compare;
  const shown = lidar.view.on && studio.view !== 'top' && lidar.scan === 'in';
  useLayoutEffect(() => {
    const node = line.current;
    const frame = node?.parentElement;
    if (node === null || frame === null || frame === undefined) return;
    // The line starts under what stands under the switch (the hint, the key), never over it.
    const under = frame.querySelector('.hg-lidar-under, .hg-studio-under-head .hg-studio-hint');
    const top = Math.max(
      room.top,
      under === null ? 0 : under.getBoundingClientRect().bottom - frame.getBoundingClientRect().top,
    );
    node.style.setProperty('--hg-lidar-compare', String(share));
    node.style.setProperty('--hg-lidar-wipe-top', `${top}px`);
    node.style.setProperty('--hg-lidar-wipe-bottom', `${room.bottom}px`);
    // A tag that would lie on a control is not drawn: near an edge, the line's own side says it.
    const controls = [...frame.querySelectorAll(KEEP_OFF)].map((one) =>
      one.getBoundingClientRect(),
    );
    for (const tag of node.querySelectorAll<HTMLElement>('.hg-lidar-wipe-tag')) {
      const r = tag.getBoundingClientRect();
      const frameBox = frame.getBoundingClientRect();
      const off = r.left < frameBox.left || r.right > frameBox.right;
      const under = controls.some(
        (c) =>
          c.width > 0 &&
          r.left < c.right &&
          r.right > c.left &&
          r.top < c.bottom &&
          r.bottom > c.top,
      );
      tag.dataset.hidden = String(off || under);
    }
  });
  if (!shown || share <= 0 || share >= 1) return null;
  // The grip takes the drag: the camera never turns under it.
  const drag = (event: PointerEvent<HTMLSpanElement>) => {
    const box = line.current?.parentElement?.getBoundingClientRect();
    if (box === undefined || box.width === 0) return;
    lidar.moves.compare((event.clientX - box.left) / box.width);
  };
  return (
    <div ref={line} className="hg-lidar-wipe">
      <span className="hg-lidar-wipe-line" />
      <span className="hg-lidar-wipe-tag" data-side="drawn" aria-hidden>
        {words.lidarCompareDrawn}
      </span>
      <span className="hg-lidar-wipe-tag" data-side="scan" aria-hidden>
        {words.lidarCompareScan}
      </span>
      <span
        className="hg-lidar-wipe-grip"
        aria-hidden
        onPointerDown={(event) => {
          event.stopPropagation();
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) drag(event);
        }}
      >
        <ShellGlyph name="chevrons-up-down" size="sm" tone="current" />
      </span>
    </div>
  );
}
