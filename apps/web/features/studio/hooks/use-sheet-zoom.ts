'use client';
import { useStableMoves } from '@raylinea/data/react';
import type { ZoomEnds } from '@raylinea/domain';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { hearHands } from './sheet-hands';
import {
  heldInRoom,
  isNearest,
  type SheetAt,
  type SheetRoom,
  tapStep,
  wholeSheet,
  zoomedAt,
  zoomStep,
} from './sheet-zoom';

/** An arrow key moves a near sheet by this share of its room. */
const KEY_SHARE = 0.2;
const MIDDLE = [0, 0] as const;

/** Which way a key moves the eye over a near sheet. */
const KEY_WAY: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

const sizesOf = (room: HTMLElement, sheet: HTMLElement): SheetRoom => ({
  room: { wide: room.clientWidth, high: room.clientHeight },
  // Its own size, with no zoom in it.
  sheet: { wide: sheet.offsetWidth, high: sheet.offsetHeight },
});

/**
 * A sheet brought near and moved by hand, by the buttons and by the keys. It is drawn anew at each size, so
 * its lines and letters stay sharp.
 */
export function useSheetZoom(): {
  readonly room: RefObject<HTMLElement | null>;
  readonly sheet: RefObject<HTMLDivElement | null>;
  readonly ends: ZoomEnds;
  readonly zoom: (way: 'in' | 'out') => void;
  /** An arrow key on a near sheet moves it; `false` where the whole sheet shows. */
  readonly move: (key: string) => boolean;
} {
  const room = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const at = useRef<SheetAt>(wholeSheet);
  const [ends, setEnds] = useState<ZoomEnds>({ nearest: false, farthest: true });
  const { change, zoom, move } = useStableMoves({
    change: (to: (now: SheetAt) => SheetAt) => {
      if (room.current === null || sheet.current === null) return;
      const next = heldInRoom(to(at.current), sizesOf(room.current, sheet.current));
      at.current = next;
      sheet.current.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.scale})`;
      const nearest = isNearest(next);
      const farthest = next.scale === wholeSheet.scale;
      setEnds((was) =>
        was.nearest === nearest && was.farthest === farthest ? was : { nearest, farthest },
      );
    },
    zoom: (way: 'in' | 'out') => change((now) => zoomedAt(now, zoomStep(way), MIDDLE)),
    move: (key: string) => {
      const way = KEY_WAY[key];
      const wide = room.current?.clientWidth ?? 0;
      if (way === undefined || at.current.scale === wholeSheet.scale) return false;
      const [x, y] = way.map((part) => part * wide * KEY_SHARE) as [number, number];
      change((now) => ({ ...now, x: now.x + x, y: now.y + y }));
      return true;
    },
  });
  useEffect(() => {
    const host = room.current;
    if (host === null) return;
    const end = hearHands(host, {
      zoom: (times, point) => change((now) => zoomedAt(now, times, point)),
      move: ([x, y]) => change((now) => ({ ...now, x: now.x + x, y: now.y + y })),
      tapTwice: (point) => change((now) => zoomedAt(now, tapStep(now), point)),
    });
    // The phone is turned, or the window made smaller: no gap is left at an edge.
    const watch = new ResizeObserver(() => change((now) => now));
    watch.observe(host);
    return () => {
      end();
      watch.disconnect();
    };
  }, [change]);
  return { room, sheet, ends, zoom, move };
}
