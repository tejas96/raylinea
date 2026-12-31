'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { GroundPoint } from '@raylinea/domain';
import { Pressable } from '@raylinea/ui';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { type KeyboardEvent, type PointerEvent, useEffect, useId, useRef } from 'react';
import type { LiveLook } from '../hooks/use-street-viewer';
import { type SceneScreen, screenOfFrame } from './scene-screen';

/** Over the scene, under the page's own parts. */
const MARK_LAYER: [number, number] = [2, 0];
const HALF_TURN_DEG = 180;
const RADIANS = Math.PI / HALF_TURN_DEG;
const TURN = 2 * HALF_TURN_DEG;
/** How far the cone reaches on the screen, and where its turn grip stands, in the mark's units. */
const CONE_REACH = 128;
/** An arrow key turns the camera this far, and moves it this far on the screen: to the next photo. */
const KEY_TURN_DEG = 10;
const KEY_MOVE = 96;
/** Each arrow key's way on the screen: to the right, and down. */
const KEY_WAY: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
/** A press that moves less than this is a press, not a drag. */
const DRAG_FROM_PX = 4;

/** The street photo's camera, as the design shows it. */
export interface RoadMarkShown {
  /** Where the photo stands, on the picture shown. */
  readonly at: GroundPoint;
  readonly look: LiveLook;
  /** Half the angle the photo sees across, at a zoom. */
  readonly coneHalfDeg: (zoom: number) => number;
  /** The camera can be moved and turned here: beside the design, never in its small box. */
  readonly grips: boolean;
  readonly labels: { readonly move: TranslatedText; readonly turn: TranslatedText };
  /** The camera dropped at a spot of the screen. */
  readonly onMove: (clientX: number, clientY: number) => void;
  /** The camera turned to a heading, clockwise from north. */
  readonly onTurn: (headingDeg: number) => void;
}

/**
 * The street photo's camera on the design (part i; board frames 2, 5 and 6): a dot
 * where the photo stands and a cone the way it looks, as wide as the photo sees. A drag of the dot
 * walks to the provider's photo nearest the drop; a drag of the small grip turns the photo. The
 * cone follows the photo on every frame it turns, so it is placed in the page, never rendered again.
 */
export function StudioRoadMark({ road, screen }: { road: RoadMarkShown; screen: SceneScreen }) {
  const { at, look } = road;
  const invalidate = useThree((three) => three.invalidate);
  const root = useRef<HTMLSpanElement>(null);
  const turner = useRef<HTMLSpanElement>(null);
  const cone = useRef<SVGPolygonElement>(null);
  const rays = useRef<SVGPathElement>(null);
  // The photo's heading less the way it shows on the screen: the map's own turn.
  const mapTurn = useRef(0);
  const dragged = useRef<{ x: number; y: number } | null>(null);
  const fill = useId();
  // The photo turned: one more frame of the scene places the cone.
  useEffect(() => look.subscribe(() => invalidate()), [look, invalidate]);

  useFrame(({ camera, size }) => {
    const now = look.get();
    const node = turner.current;
    if (now === null || node === null) return;
    const project = screenOfFrame(screen, camera, size);
    const way = now.headingDeg * RADIANS;
    const from = project(at.east, 0, -at.north);
    const to = project(at.east + Math.sin(way), 0, -(at.north + Math.cos(way)));
    if (from === null || to === null) return;
    const shown = Math.atan2(to.x - from.x, from.y - to.y) / RADIANS;
    mapTurn.current = now.headingDeg - shown;
    node.style.transform = `rotate(${shown.toFixed(1)}deg)`;
    const half = road.coneHalfDeg(now.zoom) * RADIANS;
    const x = (Math.sin(half) * CONE_REACH).toFixed(1);
    const y = (-Math.cos(half) * CONE_REACH).toFixed(1);
    cone.current?.setAttribute('points', `0,0 -${x},${y} ${x},${y}`);
    rays.current?.setAttribute('d', `M-${x} ${y}L0 0L${x} ${y}`);
  });

  const stop = (event: PointerEvent<HTMLSpanElement>) => {
    // The map under the mark neither draws nor moves for a press on it.
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveActs = {
    // An arrow walks to the photo that way, as a drop of the camera there does.
    onKeyDown: (event: KeyboardEvent<HTMLSpanElement>) => {
      const way = KEY_WAY[event.key];
      const box = root.current?.getBoundingClientRect();
      if (way === undefined || box === undefined) return;
      event.preventDefault();
      road.onMove(box.left + way[0] * KEY_MOVE, box.top + way[1] * KEY_MOVE);
    },
    onPointerDown: (event: PointerEvent<HTMLSpanElement>) => {
      stop(event);
      dragged.current = { x: event.clientX, y: event.clientY };
    },
    onPointerMove: (event: PointerEvent<HTMLSpanElement>) => {
      const from = dragged.current;
      if (from === null || root.current === null) return;
      const [x, y] = [event.clientX - from.x, event.clientY - from.y];
      root.current.style.transform = `translate(${x}px, ${y}px)`;
    },
    onPointerUp: (event: PointerEvent<HTMLSpanElement>) => {
      const from = dragged.current;
      dragged.current = null;
      if (root.current !== null) root.current.style.transform = '';
      if (from === null) return;
      const far = Math.hypot(event.clientX - from.x, event.clientY - from.y);
      if (far >= DRAG_FROM_PX) road.onMove(event.clientX, event.clientY);
    },
    onPointerCancel: () => {
      dragged.current = null;
      if (root.current !== null) root.current.style.transform = '';
    },
  };
  const turnActs = {
    // Left and right turn the camera; the photo turns with it.
    onKeyDown: (event: KeyboardEvent<HTMLSpanElement>) => {
      const way = KEY_WAY[event.key];
      const now = look.get();
      if (way === undefined || way[0] === 0 || now === null) return;
      event.preventDefault();
      road.onTurn((((now.headingDeg + way[0] * KEY_TURN_DEG) % TURN) + TURN) % TURN);
    },
    onPointerDown: stop,
    onPointerMove: (event: PointerEvent<HTMLSpanElement>) => {
      const box = root.current?.getBoundingClientRect();
      if (box === undefined || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
      const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      const shown = Math.atan2(x, -y) / RADIANS;
      road.onTurn((((shown + mapTurn.current) % TURN) + TURN) % TURN);
    },
  };

  return (
    <Html position={[at.east, 0, -at.north]} zIndexRange={MARK_LAYER}>
      <span ref={root} className="hg-road-mark" data-grips={road.grips}>
        <span ref={turner} className="hg-road-mark-turner">
          <svg className="hg-road-cone" aria-hidden="true">
            <defs>
              <radialGradient id={fill} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={CONE_REACH}>
                <stop offset="0" className="hg-road-cone-near" />
                <stop offset="1" className="hg-road-cone-far" />
              </radialGradient>
            </defs>
            <polygon ref={cone} fill={`url(#${fill})`} />
            <path ref={rays} className="hg-road-cone-rays" />
          </svg>
          {road.grips ? (
            <span className="hg-road-mark-turn" {...turnActs}>
              <Pressable
                className="hg-road-mark-hit"
                accessibilityLabel={road.labels.turn}
                ripple="none"
              >
                <span className="hg-road-mark-knob" data-kind="turn" />
              </Pressable>
            </span>
          ) : null}
        </span>
        <span className="hg-road-mark-move" {...(road.grips ? moveActs : {})}>
          {road.grips ? (
            <Pressable
              className="hg-road-mark-hit"
              accessibilityLabel={road.labels.move}
              ripple="none"
            >
              <span className="hg-road-mark-knob" data-kind="move" />
            </Pressable>
          ) : (
            <span className="hg-road-mark-knob" data-kind="move" />
          )}
        </span>
      </span>
    </Html>
  );
}
