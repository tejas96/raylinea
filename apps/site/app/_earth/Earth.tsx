'use client';

import { useInView } from 'motion/react';
import { useTheme } from 'next-themes';
import { type PointerEvent, type ReactNode, useEffect, useRef } from 'react';
import { useCalm } from '../_ui/use-media';
import styles from './earth.module.css';
import {
  ballShare,
  drawGlobe,
  landPoints,
  looks,
  markAt,
  moveOn,
  type Place,
  pointOf,
  spinTo,
  startSpin,
} from './globe';

export type Site = Place & { id: string; mark: ReactNode };

type Props = {
  sites: readonly Site[];
  /** The site that turns to the visitor. A new object turns it again after a finger moved the Earth. */
  chosen: { id: string };
  label: string;
};

const sharpest = 2;
const second = 1_000;

function placeMark(mark: HTMLElement | undefined, place: ReturnType<typeof markAt>) {
  if (!mark) return;
  mark.style.transform = place.transform;
  mark.dataset.front = String(place.front);
}

/** The Earth as live points. A finger turns it, and a chosen site comes to the front. */
export function Earth({ sites, chosen, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const marks = useRef(new Map<string, HTMLElement>());
  const calm = useCalm();
  const seen = useInView(canvas);
  const { resolvedTheme } = useTheme();
  const spin = useRef(startSpin());
  const hold = useRef<{ x: number; time: number }>(undefined);
  const wake = useRef<() => void>(undefined);

  useEffect(() => {
    const site = sites.find(({ id }) => id === chosen.id);
    if (site) spin.current.target = spinTo(site);
    wake.current?.();
  }, [sites, chosen]);

  useEffect(() => {
    const sheet = canvas.current;
    const context = sheet?.getContext('2d');
    if (!seen || !sheet || !context) return;
    const points = landPoints();
    const look = looks[resolvedTheme === 'dark' ? 'dark' : 'light'];
    const places = sites.map((site) => ({ id: site.id, point: pointOf(site) }));
    let frame = 0;
    let before = performance.now();

    function show(time: number) {
      if (!sheet || !context) return;
      const held = hold.current !== undefined;
      const moves = moveOn(spin.current, (time - before) / second, { calm, held });
      before = time;
      const { angle } = spin.current;
      const wide = sheet.clientWidth;
      const size = Math.round(wide * Math.min(sharpest, devicePixelRatio));
      if (sheet.width !== size) {
        sheet.width = size;
        sheet.height = size;
      }
      drawGlobe({ context, size, radius: size * ballShare, look }, points, angle);
      for (const { id, point } of places) {
        placeMark(marks.current.get(id), markAt(point, angle, wide));
      }
      frame = moves ? requestAnimationFrame(show) : 0;
    }
    // The Earth is drawn only while it moves. A press, a finger or a new size starts it again.
    function start() {
      if (frame) return;
      before = performance.now();
      frame = requestAnimationFrame(show);
    }
    wake.current = start;
    const size = new ResizeObserver(start);
    size.observe(sheet);
    return () => {
      wake.current = undefined;
      size.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [seen, sites, calm, resolvedTheme]);

  function grab(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    hold.current = { x: event.clientX, time: event.timeStamp };
    spin.current.target = undefined;
  }
  function turn(event: PointerEvent<HTMLCanvasElement>) {
    if (!hold.current) return;
    const way = (event.clientX - hold.current.x) / (event.currentTarget.clientWidth * ballShare);
    const time = Math.max(1, event.timeStamp - hold.current.time) / second;
    spin.current.angle += way;
    spin.current.speed = way / time;
    hold.current = { x: event.clientX, time: event.timeStamp };
    wake.current?.();
  }

  return (
    <div className={styles.earth} role="img" aria-label={label}>
      <canvas
        ref={canvas}
        onPointerDown={grab}
        onPointerMove={turn}
        onLostPointerCapture={() => {
          hold.current = undefined;
          wake.current?.();
        }}
      />
      {sites.map(({ id, mark }) => (
        <span
          key={id}
          ref={(part) => {
            if (part) marks.current.set(id, part);
            else marks.current.delete(id);
          }}
          className={styles.mark}
          data-front="false"
          data-chosen={id === chosen.id}
          aria-hidden="true"
        >
          {mark}
        </span>
      ))}
    </div>
  );
}
