'use client';
import {
  type SteelPoint,
  type SteelUp,
  type SteelWalkFree,
  steelPlanLaid,
} from '@raylinea/data/react';
import type { MeasurementSystem, ScreenBox, ScreenPoint } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { ThemePalette } from '@raylinea/theme';
import { useFormat } from '@raylinea/ui';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import { type Group, Vector3 } from 'three';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { lengthLook } from './StudioObjectMarks';
import {
  barsKept,
  middleOf,
  moveFigure,
  phoneWide,
  type ScreenSize,
  sceneOf,
  screenOf,
  shifted,
  tickOf,
} from './steel-view-marks';

/**
 * The walk's free height: a line from the floor up to the lowest steel, ticked at
 * both ends, and its figure. Wherever the eye walks or turns it stands at the nearest place of the
 * lowest steel in sight, far enough off to be seen whole; its figure is laid by the studio's placing
 * rule clear of the table's legs and the bars over the map.
 */

/** The mark takes a place at least this far from the eye, where one is in sight, so all of it shows. */
const NEAR_M = 2.2;
/** A place nearer the screen's sides than this leaves its figure no room. */
const SIDE_PX = 70;
/** A leg's box on the screen, this much wider each side than the leg's line. */
const LEG_PX = 3;
/** Drawn on the floor's own height: the line starts on it. */
const ON = 0;

type Words = StudioCanvasWords['steel']['views'];
type Screen = (p: SteelPoint, lift?: number) => ScreenPoint | null;

/** The mark now: which place of the lowest steel, and the way across the eye's look its ticks lie. */
interface Picked {
  readonly at: number;
  readonly across: { readonly east: number; readonly north: number };
}

/** Whether a place's whole line is in sight, clear of the screen's sides and the bars over the map. */
function inSight(up: SteelUp, screen: Screen, size: ScreenSize, room: ChromeRoom): boolean {
  const [a, b] = [screen(up.a, ON), screen(up.b, ON)];
  const middle = screen(middleOf(up.a, up.b), ON);
  if (a === null || b === null || middle === null) return false;
  const wide = middle.x > SIDE_PX && middle.x < size.width - SIDE_PX;
  return wide && Math.min(a.y, b.y) > room.top && Math.max(a.y, b.y) < size.height - room.bottom;
}

/** The nearest place in sight at least `NEAR_M` off, else the farthest nearer one; `null`: none. */
function pickOf(
  free: SteelWalkFree,
  screen: Screen,
  eye: Vector3,
  size: ScreenSize,
  room: ChromeRoom,
): Picked | null {
  const ground: SteelPoint = { east: eye.x, north: -eye.z, upM: 0 };
  let best: { at: number; away: number; whole: boolean } | null = null;
  for (const [at, up] of free.at.entries()) {
    if (!inSight(up, screen, size, room)) continue;
    const away = Math.hypot(up.a.east - ground.east, up.a.north - ground.north);
    const whole = away >= NEAR_M;
    const nearer = whole ? away < (best?.away ?? 0) : away > (best?.away ?? 0);
    if (best === null || (whole && !best.whole) || (whole === best.whole && nearer))
      best = { at, away, whole };
  }
  const up = best === null ? undefined : free.at[best.at];
  if (best === null || up === undefined) return null;
  return { at: best.at, across: tickOf(ground, up.a) };
}

/** Each leg of the table as a box on the screen: the figure keeps off them. */
function legBoxes(free: SteelWalkFree, screen: Screen): ScreenBox[] {
  return free.legs.flatMap((leg) => {
    const [a, b] = [screen(leg.a, ON), screen(leg.b, ON)];
    if (a === null || b === null) return [];
    const [x, y] = [Math.min(a.x, b.x) - LEG_PX, Math.min(a.y, b.y)];
    return [{ x, y, w: Math.abs(a.x - b.x) + LEG_PX * 2, h: Math.abs(a.y - b.y) }];
  });
}

export function StudioSteelWalkFree({
  free,
  words,
  units,
  palette,
  room,
}: {
  free: SteelWalkFree;
  words: Words;
  units: MeasurementSystem;
  palette: ThemePalette;
  /** The bars over the map: the figure never stands under one. */
  room: ChromeRoom;
}) {
  const format = useFormat();
  const [picked, setPicked] = useState<Picked | null>(null);
  const group = useRef<Group>(null);
  const figure = useRef<HTMLSpanElement>(null);
  const point = useRef(new Vector3()).current;
  const text = words.walk.mark(format.steelLength(free.metres, units));
  // Each drawn frame finds the place to mark from where the eye stands now, and lays the figure.
  useFrame(({ camera, size }) => {
    const at = group.current;
    if (at === null) return;
    const screen = screenOf(at.matrixWorld, camera, size, point);
    const now = pickOf(free, screen, camera.position, size, room);
    if (now?.at !== picked?.at) {
      setPicked(now);
      return;
    }
    const up = now === null ? undefined : free.at[now.at];
    const node = figure.current;
    if (up === undefined || node === null) return;
    const [a, b] = [screen(up.a, ON), screen(up.b, ON)];
    const anchor = screen(middleOf(up.a, up.b), ON) ?? undefined;
    if (a === null || b === null) return;
    const keep = [...barsKept(size, room), ...legBoxes(free, screen)];
    const ask = { id: 'free', text, a, b, prio: 0, always: true };
    const phone = phoneWide(size);
    const placed = steelPlanLaid([ask], { w: size.width, h: size.height, keep, phone });
    moveFigure(node, placed.get('free'), anchor);
  });
  const up = picked === null ? undefined : free.at[picked.at];
  const look = { transparent: true, depthTest: false };
  // A dark line under a light one: it reads against the sky, a wall and the floor alike.
  const ink = {
    color: palette['scene-shade'],
    lineWidth: lengthLook.widthPx + 2,
    renderOrder: lengthLook.order,
  };
  const mark = {
    color: palette['scene-mark'],
    lineWidth: lengthLook.widthPx,
    renderOrder: lengthLook.order + 1,
  };
  return (
    <group ref={group}>
      {up === undefined || picked === null ? null : (
        <>
          {[ink, mark].map((one) => (
            <group key={one.renderOrder}>
              <Line points={[sceneOf(up.a, ON), sceneOf(up.b, ON)]} {...one} {...look} />
              {[up.a, up.b].map((end) => (
                <Line
                  key={end.upM}
                  points={[
                    sceneOf(shifted(end, picked.across, 1), ON),
                    sceneOf(shifted(end, picked.across, -1), ON),
                  ]}
                  {...one}
                  {...look}
                />
              ))}
            </group>
          ))}
          <Html
            position={[...sceneOf(middleOf(up.a, up.b), ON)]}
            center
            zIndexRange={[...lengthLook.z]}
            className="hg-measure-mark"
          >
            <span ref={figure} className="hg-steel-plan-figure" data-kind="size" data-hidden="true">
              {text}
            </span>
          </Html>
        </>
      )}
    </group>
  );
}
