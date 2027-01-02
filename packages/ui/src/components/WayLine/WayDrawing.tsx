import type { PlantState, WayPart } from '@raylinea/domain';
import { motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../primitives/use-reduced-motion';
import { cn } from '../../shadcn/cn';
import {
  halfRing,
  inkPath,
  lineAt,
  lostPath,
  restPath,
  startIn,
  startOf,
  sunOf,
  type WayBox,
} from './WayLine.shapes';
import type { walkTo } from './walk';

interface WayDrawingProps {
  box: WayBox;
  width: number;
  /** `null`: no one job, so no roof stands anywhere. */
  at: WayPart | null;
  plant: PlantState;
  isLost?: boolean;
  /** Nothing of it is done: the line of a page that is still empty. */
  isEmpty?: boolean;
}

/** The roof goes to its new place, and its ink is drawn behind it. */
function useWalk(start: number): ReturnType<typeof useMotionValue<number>> {
  const calm = useReducedMotion();
  const place = useMotionValue(start);
  const first = useRef(true);
  useEffect(() => {
    const isFirst = first.current;
    first.current = false;
    if (isFirst || calm) {
      place.set(start);
      return;
    }
    let walk: ReturnType<typeof walkTo> | null = null;
    let isOver = false;
    // The line stands still on most pages, so what moves it is not in them.
    import('./walk').then(
      (file) => {
        if (!isOver) walk = file.walkTo(place, start);
      },
      () => place.set(start),
    );
    return () => {
      isOver = true;
      walk?.stop();
    };
  }, [place, start, calm]);
  return place;
}

/** The line itself. What it says is in the words under it, so it is hidden from a screen reader. */
export function WayDrawing({ box, width, at, plant, isLost, isEmpty }: WayDrawingProps) {
  const start = at === null ? width : startOf(at, width);
  const place = useWalk(start);
  const ink = useTransform(place, (x) => inkPath(box, x));
  const rest = useTransform(place, (x) => restPath(box, x, width));
  const y = box.height - 2;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${width} ${box.height}`}
      width={width}
      height={box.height}
      fill="none"
      strokeWidth={box.stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block overflow-visible rtl:-scale-x-100"
    >
      {at === null ? (
        <path
          d={`M${box.stroke / 2} ${y}L${width - box.stroke / 2} ${y}`}
          className={isEmpty === true ? 'stroke-input' : 'stroke-chosen'}
        />
      ) : isLost === true ? (
        <path d={lostPath(box, start)} className="stroke-chosen" />
      ) : (
        <>
          <motion.path d={rest} className="stroke-input" />
          <motion.path d={ink} className={isEmpty === true ? 'stroke-input' : 'stroke-chosen'} />
        </>
      )}
      {isLost === true ? null : <Sun box={box} width={width} at={at} plant={plant} />}
    </svg>
  );
}

interface StepsDrawingProps {
  box: WayBox;
  width: number;
  /** The step in hand, from 0. -1: all are done, and the line is all ink. */
  place: number;
  count: number;
}

/** The same line for a few steps that are no part of a job's way: no sun stands on it. */
export function StepsDrawing({ box, width, place, count }: StepsDrawingProps) {
  const walk = useWalk(place < 0 ? width : startIn(place, count, width));
  const ink = useTransform(walk, (x) => inkPath(box, x));
  const rest = useTransform(walk, (x) => restPath(box, x, width));
  const y = lineAt(box);
  const edge = box.stroke / 2;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${width} ${box.height}`}
      width={width}
      height={box.height}
      fill="none"
      strokeWidth={box.stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block overflow-visible rtl:-scale-x-100"
    >
      {place < 0 ? (
        <path d={`M${edge} ${y}L${width - edge} ${y}`} className="stroke-chosen" />
      ) : (
        <>
          <motion.path d={rest} className="stroke-input" />
          <motion.path d={ink} className="stroke-chosen" />
        </>
      )}
    </svg>
  );
}

function Sun({ box, width, at, plant }: Pick<WayDrawingProps, 'box' | 'width' | 'at' | 'plant'>) {
  const calm = useReducedMotion();
  const sun = sunOf(box, width, at, plant);
  const before = useRef(sun.kind);
  const rises = !calm && before.current !== 'disc';
  useEffect(() => {
    before.current = sun.kind;
  }, [sun.kind]);
  if (sun.kind === 'half') {
    return (
      <path d={halfRing(sun, box.sun)} strokeWidth={box.ring} className="stroke-input-hover" />
    );
  }
  if (sun.kind === 'ring') {
    return (
      <circle
        cx={sun.x}
        cy={sun.y}
        r={box.sun - box.ring / 2}
        strokeWidth={box.ring}
        className="stroke-input-hover"
      />
    );
  }
  return (
    <circle
      cx={sun.x}
      cy={sun.y}
      r={box.sun}
      stroke="none"
      className={cn(
        'fill-sun transition-[translate,opacity] duration-(--dur-scene) ease-(--ease-enter)',
        rises && 'starting:translate-y-4 starting:opacity-0',
      )}
    />
  );
}
