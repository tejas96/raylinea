import { type RefObject, useEffect, useRef, useState } from 'react';

/** The attribute a column, and its name in the row over the board, is found by under the pointer. */
export const DROP = 'data-drop';

/** How near an edge of the board the pointer slides it, px, and how fast, px a millisecond. */
const EDGE = 56;
const SPEED = 0.8;
/** The longest frame that counts, ms: after a stall the board goes on, it does not leap. */
const FRAME_MAX = 50;

interface Point {
  x: number;
  y: number;
}

interface BoardDrag<Stage> {
  card: string;
  /** Where the card may go. */
  to: readonly Stage[];
  /** The one of those under the pointer. */
  over: Stage | null;
}

/** A card in hand: what is under it, and the board that slides as it nears an edge. */
export function useBoardDrag<Stage extends string>(board: RefObject<HTMLElement | null>) {
  const [drag, setDrag] = useState<BoardDrag<Stage> | null>(null);
  const at = useRef<Point>({ x: 0, y: 0 });
  const held = drag !== null;

  // Looked at on each frame, not on each move: the board slides on under a pointer that rests.
  useEffect(() => {
    if (!held) return;
    let last = performance.now();
    let frame = 0;
    const look = (time: number) => {
      const step = SPEED * Math.min(Math.max(time - last, 0), FRAME_MAX);
      last = time;
      slideNearEdge(board.current, at.current.x, step);
      const under = dropUnder(at.current);
      setDrag((now) => {
        if (now === null) return now;
        const over = now.to.find((key) => key === under) ?? null;
        return over === now.over ? now : { ...now, over };
      });
      frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [held, board]);

  return {
    drag,
    start: (card: string, to: readonly Stage[], point: Point) => {
      at.current = point;
      setDrag({ card, to, over: null });
    },
    move: (point: Point) => {
      at.current = point;
    },
    /** The column the card was let go over, if it may go there. */
    end: (): Stage | null => {
      const under = dropUnder(at.current);
      setDrag(null);
      return drag?.to.find((key) => key === under) ?? null;
    },
  };
}

function slideNearEdge(box: HTMLElement | null, x: number, step: number): void {
  if (box === null) return;
  const { left, right } = box.getBoundingClientRect();
  // To the last column's end, not the box's own: the card held past it makes the box longer.
  const last = box.lastElementChild?.getBoundingClientRect();
  const isLastLeft = getComputedStyle(box).direction === 'rtl';
  const room = last === undefined ? 0 : isLastLeft ? left - last.left : last.right - right;
  const toLast = Math.max(0, Math.min(step, room));
  if (x < left + EDGE) box.scrollLeft -= isLastLeft ? toLast : step;
  else if (x > right - EDGE) box.scrollLeft += isLastLeft ? step : toLast;
}

function dropUnder({ x, y }: Point): string | null {
  const found = document.elementsFromPoint(x, y).find((element) => element.hasAttribute(DROP));
  return found?.getAttribute(DROP) ?? null;
}
