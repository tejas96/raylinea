import type { ModelPoint } from '@raylinea/domain';
import { Vector3 } from 'three';

/**
 * A world point as the scene holds it: the world is east, north and up from the pin; the
 * scene's ways are east, up and south. Every steel and weather layer turns its points here.
 */

export type ScenePoint = [number, number, number];

/** East, north and up as the scene's east, up and south. */
export const sceneAt = (east: number, north: number, up: number): ScenePoint => [east, up, -north];

/** The same point as a vector, for a camera or a matrix. */
export const sceneVectorAt = (east: number, north: number, up: number): Vector3 =>
  new Vector3(east, up, -north);

/** A point of the scene as the world holds it. */
export const worldPointAt = ({ x, y, z }: Vector3): ModelPoint => ({ east: x, north: -z, up: y });
