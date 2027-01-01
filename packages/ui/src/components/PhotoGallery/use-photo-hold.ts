import { spring, useShouldReduceMotion, useTempoTransition } from '@animate-ui/react/utils/motion';
import {
  animate,
  type MotionValue,
  type PanInfo,
  useIsPresent,
  useMotionValue,
} from 'motion/react';
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { heldIn, NEAR, reachOf, type Shift, swipeOf } from './PhotoGallery.logic';

/** What the window's keys do with the photo in it. */
export interface PhotoHold {
  /** Moves a near photo under the window. */
  readonly pan: (by: Shift) => void;
}

interface PhotoHoldOptions {
  near: boolean;
  onNear: (near: boolean) => void;
  /** Whether there is a photo on that side. */
  onStep: (step: 1 | -1) => boolean;
  /** Where the photo grows from: the tile that was pressed. */
  from: DOMRect | null;
  hold: RefObject<PhotoHold | null>;
}

const REST: Shift = { x: 0, y: 0 };

/** How far a hand may shake in a press, in px. */
const STILL = 6;

const middleOf = (box: DOMRect): Shift => ({
  x: box.left + box.width / 2,
  y: box.top + box.height / 2,
});

/** How a hand holds one photo: it grows from its tile, a press brings it near, a swipe changes it. */
export function usePhotoHold({ near, onNear, onStep, from, hold }: PhotoHoldOptions) {
  const room = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [x, y, scale] = [useMotionValue(0), useMotionValue(0), useMotionValue(1)];
  const [reach, setReach] = useState(REST);
  /** From the photo's middle to what was pressed: that stays under the finger as it comes near. */
  const pressed = useRef(REST);
  const calm = useShouldReduceMotion();
  const slide = useTempoTransition(spring.slide);
  const here = useIsPresent();

  const move = (value: MotionValue<number>, to: number) => {
    if (calm) value.jump(to);
    else animate(value, to, slide);
  };
  /** Where the photo goes, while it still moves: a second key adds to it. */
  const aim = useRef(REST);
  const shiftTo = (to: Shift) => {
    aim.current = to;
    move(x, to.x);
    move(y, to.y);
  };
  const moveTo = (to: Shift, size: number) => {
    shiftTo(to);
    move(scale, size);
  };

  // Once, as it mounts: only the first photo of a window has a tile to come from.
  const arrive = useRef(() => {
    const now = box.current?.getBoundingClientRect();
    if (from === null || calm || now === undefined || now.width === 0) return;
    const [start, end] = [middleOf(from), middleOf(now)];
    x.jump(start.x - end.x);
    y.jump(start.y - end.y);
    scale.jump(Math.max(from.width / now.width, from.height / now.height));
    moveTo(REST, 1);
  });
  useLayoutEffect(() => arrive.current(), []);

  /** Brings it near, to `to`, or as far that way as it goes in the room it has now. */
  const bringTo = (to: Shift) => {
    const [photo, space] = [box.current, room.current];
    if (photo === null || space === null) return;
    const size = { width: photo.offsetWidth, height: photo.offsetHeight };
    const far = reachOf(size, { width: space.clientWidth, height: space.clientHeight });
    setReach(far);
    moveTo(heldIn(to, far), NEAR);
  };
  const moves = useRef({ near: () => {}, again: () => {}, rest: () => {} });
  useLayoutEffect(() => {
    moves.current = {
      near: () => {
        const { x: across, y: under } = pressed.current;
        pressed.current = REST;
        bringTo({ x: -across * (NEAR - 1), y: -under * (NEAR - 1) });
      },
      again: () => bringTo(aim.current),
      rest: () => moveTo(REST, 1),
    };
  });
  useEffect(() => {
    const space = room.current;
    if (!near || space === null) return;
    moves.current.near();
    // A phone that is turned has another room, and the photo another size in it.
    const watch = new ResizeObserver(() => moves.current.again());
    watch.observe(space);
    return () => {
      watch.disconnect();
      moves.current.rest();
    };
  }, [near]);
  // One that was on its way out and is called back stands where a swipe left it.
  const left = useRef(false);
  useEffect(() => {
    if (here && left.current) moves.current.rest();
    left.current = !here;
  }, [here]);

  useLayoutEffect(() => {
    if (!here) return;
    const mine: PhotoHold = {
      pan: (by) => {
        const { x: across, y: under } = aim.current;
        shiftTo(heldIn({ x: across + by.x, y: under + by.y }, reach));
      },
    };
    hold.current = mine;
    return () => {
      if (hold.current === mine) hold.current = null;
    };
  });

  const down = useRef(REST);
  const take = (point: Shift) => {
    down.current = point;
  };
  const press = (point: Shift) => {
    // The end of a drag is a press too.
    const moved = Math.hypot(point.x - down.current.x, point.y - down.current.y);
    const now = box.current?.getBoundingClientRect();
    if (moved > STILL || now === undefined) return;
    const middle = middleOf(now);
    pressed.current = { x: point.x - middle.x, y: point.y - middle.y };
    onNear(!near);
  };

  const letGo = (info: PanInfo, cut: boolean) => {
    const space = room.current;
    aim.current = heldIn({ x: x.get(), y: y.get() }, reach);
    if (near || space === null) return;
    // The browser took the fingers, to bring the whole window near.
    if (cut) return shiftTo(REST);
    const rtl = getComputedStyle(space).direction === 'rtl';
    const step = swipeOf(info.offset.x, info.velocity.x, space.clientWidth, rtl);
    if (step === 0 || !onStep(step)) shiftTo(REST);
  };

  return { room, box, style: { x, y, scale }, reach, take, press, letGo };
}
