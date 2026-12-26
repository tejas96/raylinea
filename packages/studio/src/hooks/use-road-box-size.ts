'use client';
import {
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
  useLayoutEffect,
  useRef,
} from 'react';

/** The size a person dragged a box to, in the page's own units. */
interface Asked {
  readonly w: number;
  readonly h: number;
}

/** Where the device keeps the sizes, one for each box. */
const KEY = 'hg.studio.road-box';
/** This visit's sizes, for a browser that refuses storage. */
let held: Record<string, Asked> = {};

/**
 * The road view's small boxes a person sizes — the street photo beside the
 * design (a desktop's panel, a phone's foot box) and the design small on the big photo — and which
 * way a drag of the grip grows each: the grip stands on the corner away from where the box is held.
 * A phone's foot box is as wide as the screen: only its height changes.
 */
const GROWS = {
  panel: { x: -1, y: 1 },
  pip: { x: 0, y: -1 },
  small: { x: 1, y: -1 },
} as const;
export type RoadBoxSized = keyof typeof GROWS;
/** The custom properties the studio's CSS reads the asked size from, and holds within its limits. */
const ASKED: Record<RoadBoxSized, readonly [string, string]> = {
  panel: ['--hg-road-box-w-asked', '--hg-road-box-h-asked'],
  pip: ['--hg-road-box-w-asked', '--hg-road-box-h-asked'],
  small: ['--hg-road-small-w-asked', '--hg-road-small-h-asked'],
};
/** A press that strays less than this far is still a press: a finger never lands quite still. */
const PRESS_STRAYS = 4;
/** An arrow key grows or shrinks the box by this share of itself. */
const KEY_SHARE = 0.1;
const ARROWS: Record<string, { readonly x: number; readonly y: number }> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

const whole = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

function kept(): Record<string, Asked> {
  try {
    const sizes: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '{}');
    return typeof sizes === 'object' && sizes !== null ? (sizes as Record<string, Asked>) : {};
  } catch {
    // A private window or blocked storage: this visit's sizes.
    return held;
  }
}

/** The size kept for a box; `null` for none, or for one a page of another shape wrote. */
function keptAt(slot: string): Asked | null {
  const asked: Partial<Asked> | undefined = kept()[slot];
  return asked !== undefined && whole(asked.w) && whole(asked.h)
    ? { w: asked.w, h: asked.h }
    : null;
}

function keep(slot: string, asked: Asked | null): void {
  const sizes = { ...kept() };
  if (asked === null) delete sizes[slot];
  else sizes[slot] = asked;
  held = sizes;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(sizes));
  } catch {
    // Blocked storage: the size is kept for this visit only.
  }
}

/**
 * A small box's size, as a person drags its grip. The asked size is written on the studio as two
 * custom properties; the studio's CSS holds it within what the screen has room for, so this reads
 * the size the box really took and keeps that on the device. A double press, or Enter, gives the
 * first size back; the arrow keys size it from the keyboard.
 */
export function useRoadBoxSize(box: RoadBoxSized, phone: boolean) {
  const holder = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    /** The pointer that began the drag: no other moves it. */
    id: number;
    x: number;
    y: number;
    from: Asked;
    before: Asked | null;
    moved: boolean;
  } | null>(null);
  // A phone's small design is narrower than a desktop's: each keeps its own size.
  const slot = box === 'small' && phone ? 'small-phone' : box;

  const ask = (asked: Asked | null) => {
    const studio = holder.current?.closest<HTMLElement>('.hg-studio');
    if (studio == null) return;
    const [w, h] = ASKED[box];
    if (asked === null) {
      studio.style.removeProperty(w);
      studio.style.removeProperty(h);
      return;
    }
    studio.style.setProperty(w, `${Math.max(0, asked.w)}px`);
    studio.style.setProperty(h, `${Math.max(0, asked.h)}px`);
  };
  const taken = (): Asked | null => {
    const now = holder.current?.getBoundingClientRect();
    return now === undefined ? null : { w: now.width, h: now.height };
  };
  /** The size the box really took is the one kept: a drag past a limit keeps the limit. */
  const settle = () => {
    const now = taken();
    if (now === null) return;
    ask(now);
    keep(slot, now);
  };
  const first = () => {
    ask(null);
    keep(slot, null);
  };

  /** How many presses in a row moved nothing. */
  const still = useRef(0);
  // A drag the phone took away keeps nothing: the box goes back to where the drag began. The
  // capture also ends after every press let go, when no drag is held.
  const away = (event: PointerEvent<HTMLElement>) => {
    const hold = drag.current;
    if (hold === null || hold.id !== event.pointerId) return;
    drag.current = null;
    ask(hold.before);
  };

  // Before the first paint, so a kept size never shows as a jump from the first one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the kept size is put on as the box, or its slot, changes
  useLayoutEffect(() => {
    ask(keptAt(slot));
  }, [slot]);

  return {
    holder,
    acts: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        const from = taken();
        if (from === null) return;
        // The browser starts no drag-and-drop of its own from the press: that would take the drag away.
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          from,
          before: keptAt(slot),
          moved: false,
        };
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const hold = drag.current;
        if (hold === null || hold.id !== event.pointerId) return;
        const by = { x: event.clientX - hold.x, y: event.clientY - hold.y };
        if (!hold.moved && Math.hypot(by.x, by.y) < PRESS_STRAYS) return;
        hold.moved = true;
        ask({ w: hold.from.w + by.x * GROWS[box].x, h: hold.from.h + by.y * GROWS[box].y });
      },
      onPointerUp: (event: PointerEvent<HTMLElement>) => {
        const hold = drag.current;
        if (hold === null || hold.id !== event.pointerId) return;
        drag.current = null;
        // A press that moved nothing asks for nothing: the first size stays the first size.
        if (hold.moved) settle();
        still.current = hold.moved ? 0 : still.current + 1;
      },
      onPointerCancel: away,
      onLostPointerCapture: away,
      onDragStart: (event: DragEvent<HTMLElement>) => event.preventDefault(),
      // Two presses that moved nothing: two quick drags are no double press.
      onDoubleClick: () => {
        if (still.current >= 2) first();
        still.current = 0;
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        const arrow = ARROWS[event.key];
        const now = taken();
        if (event.key === 'Enter') first();
        else if (arrow !== undefined && now !== null) {
          ask({
            w: now.w * (1 + arrow.x * GROWS[box].x * KEY_SHARE),
            h: now.h * (1 + arrow.y * GROWS[box].y * KEY_SHARE),
          });
          settle();
        } else return;
        // The map's own keys pan it: an arrow on the grip is the grip's alone.
        event.preventDefault();
        event.stopPropagation();
      },
    },
  };
}
