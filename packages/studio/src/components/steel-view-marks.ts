import type { SteelPoint } from '@raylinea/data/react';
import type { MarkPlaced, ScreenBox, ScreenPoint } from '@raylinea/domain';
import type { Camera, Matrix4, Vector3 } from 'three';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { sceneAt } from './scene-point';

/**
 * What the views of the steel write on the roof share: where a point stands
 * in the scene and on the screen, a length's ticks, and a figure moved to the box the placing rule laid
 * it in.
 */

/** Lines stand this far over the floor, so the floor never hides them. */
const LIFT_M = 0.03;
/** Each end of a length has a short tick across it. */
const TICK_M = 0.12;
/** Narrower than this, the screen is a phone's: fewer figures stand. */
const PHONE_PX = 600;

export type At = readonly [number, number, number];
export type ScreenSize = { readonly width: number; readonly height: number };

/** The screen is a phone's: fewer figures stand on it. */
export const phoneWide = (size: ScreenSize): boolean => size.width < PHONE_PX;

export const sceneOf = (p: SteelPoint, lift = LIFT_M): At => sceneAt(p.east, p.north, p.upM + lift);
export const middleOf = (a: SteelPoint, b: SteelPoint): SteelPoint => ({
  east: (a.east + b.east) / 2,
  north: (a.north + b.north) / 2,
  upM: (a.upM + b.upM) / 2,
});

/** Where a point stands on the screen, as the camera sees it now; `null` behind it. */
export function screenOf(world: Matrix4, camera: Camera, size: ScreenSize, point: Vector3) {
  return (p: SteelPoint, lift = LIFT_M): ScreenPoint | null => {
    const [x, y, z] = sceneOf(p, lift);
    point.set(x, y, z).applyMatrix4(world).project(camera);
    if (point.z < -1 || point.z > 1) return null;
    return { x: ((point.x + 1) / 2) * size.width, y: ((1 - point.y) / 2) * size.height };
  };
}

/** The bars over the map, at the screen's top and foot: no figure stands under one. */
export const barsKept = (size: ScreenSize, free: ChromeRoom): ScreenBox[] => [
  { x: 0, y: 0, w: size.width, h: free.top },
  { x: 0, y: size.height - free.bottom, w: size.width, h: free.bottom },
];

/** A thin line shorter than this, px, from a figure's edge to its point is not drawn. */
const LEAD_LEAST_PX = 4;
/** A share of the way smaller than this is none: the edge lies past it at any size. */
const NO_SHARE = 1e-9;

/**
 * A figure moved from the point it hangs on to the box it was laid in, hidden with none; laid away from
 * its point, a thin line runs from its edge back to it (`--hg-lead-*`, the stylesheet draws it).
 */
export function moveFigure(
  node: HTMLElement,
  placed: Pick<MarkPlaced, 'box' | 'from' | 'far'> | undefined,
  anchor: ScreenPoint | undefined,
) {
  node.dataset.hidden = String(placed === undefined || anchor === undefined);
  if (placed === undefined || anchor === undefined) return;
  const { box, from, far } = placed;
  const middle = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  const dx = Math.round(middle.x - anchor.x);
  const dy = Math.round(middle.y - anchor.y);
  node.style.transform = `translate(${dx}px, ${dy}px)`;
  const [lx, ly] = [from.x - middle.x, from.y - middle.y];
  const long = Math.hypot(lx, ly);
  const [ux, uy] = long === 0 ? [0, 0] : [Math.abs(lx / long), Math.abs(ly / long)];
  // From the middle, the box's edge lies this far along the way to the point.
  const edge = Math.min(box.w / 2 / Math.max(ux, NO_SHARE), box.h / 2 / Math.max(uy, NO_SHARE));
  const lead = far ? long - edge : 0;
  node.dataset.far = String(lead >= LEAD_LEAST_PX);
  if (lead < LEAD_LEAST_PX) return;
  node.style.setProperty('--hg-lead-turn', `${Math.atan2(ly, lx)}rad`);
  node.style.setProperty('--hg-lead-edge', `${edge}px`);
  node.style.setProperty('--hg-lead-long', `${lead}px`);
}

/** The way across a length, on the floor, a tick's half long. */
export function tickOf(a: SteelPoint, b: SteelPoint): { east: number; north: number } {
  const [de, dn] = [b.east - a.east, b.north - a.north];
  const long = Math.hypot(de, dn) || 1;
  return { east: (-dn / long) * (TICK_M / 2), north: (de / long) * (TICK_M / 2) };
}

export const shifted = (
  p: SteelPoint,
  by: { east: number; north: number },
  k: number,
): SteelPoint => ({
  ...p,
  east: p.east + by.east * k,
  north: p.north + by.north * k,
});
