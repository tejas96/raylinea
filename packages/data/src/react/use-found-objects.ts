'use client';
import type { SiteDataWire } from '@raylinea/contracts';
import type {
  Coordinate,
  FoundObject,
  GroundPoint,
  Read,
  Roof,
  RoofScene,
  SightAt,
  SiteLineUp,
} from '@raylinea/domain';
import { pointInside } from '@raylinea/domain';
import {
  buildingAt,
  bumpAt,
  foundObjectsOf,
  ownBuildingsOf,
  type SiteGrids,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { FoundRead } from './objects-screen-of';

export interface FoundInput {
  /** The Objects step is in hand: the finder runs only then. */
  readonly here: boolean;
  readonly read: Read<SiteDataWire>;
  readonly grids: SiteGrids | null;
  readonly lineUp: SiteLineUp;
  /** The roofs on screen, and the model drawn from them. */
  readonly roofs: readonly Roof[];
  /**
   * The same roofs at their straight-down places, in the same order: the height map is read there,
   * whichever picture shows, and each find on a roof is moved back to its roof on screen.
   */
  readonly straight: readonly Roof[];
  readonly scene: RoofScene;
  readonly pin: Coordinate | null;
}

/**
 * What the scan shows raised on a roof at a point on screen (tap a bump); `null` there is none.
 * `roof`: the roof the tap landed on, by its place in the design — a stair room over its roof.
 */
export type BumpReader = (at: GroundPoint, roof: number) => FoundObject | null;
/** The scan building a line of sight on screen meets (a neighbour by hand); `null` with none. */
export type BuildingReader = (sight: SightAt) => FoundObject | null;
/** The scan's ground at a point on screen, above the datum: where a neighbour's block stands. */
export type GroundReader = (at: GroundPoint) => number;

/** The reads that carry nothing, one object each, so a part that shows them never draws again. */
const LOADING: FoundRead = { kind: 'loading' };
const EMPTY: FoundRead = { kind: 'empty' };

/**
 * The things the site data shows round the roofs (chunk 4): read from the data the
 * design already has, with no new call, once the step is in hand and again when a roof changes. The
 * map is drawn moved by the line-up: the finder reads in the map's own places, and its finds are
 * moved back onto the picture. A tap on a raised part of a roof (frame 8) and the building a
 * neighbour is placed on (frame 9) are read the same way; with no height data nothing is read.
 */
export function useFoundObjects(input: FoundInput): {
  readonly found: FoundRead;
  readonly bumpAt: BumpReader | null;
  readonly buildingAt: BuildingReader | null;
  readonly groundAt: GroundReader;
} {
  const { here, read, grids, lineUp, roofs, straight, scene, pin } = input;
  const finder = useMemo(() => {
    if (read.kind !== 'ready' || grids === null || grids.areas.length === 0 || pin === null) {
      return null;
    }
    const shift = roofShiftsOf(roofs, straight);
    const toMap = (p: GroundPoint) => ({
      east: p.east - lineUp.east,
      north: p.north - lineUp.north,
    });
    const back = (p: GroundPoint) => ({
      east: p.east + lineUp.east,
      north: p.north + lineUp.north,
    });
    // A find on a roof moves with its roof from its straight-down place to its place on screen.
    const shown = (thing: FoundObject): FoundObject => {
      const by = shift(thing.roof);
      const moved = (p: GroundPoint) => {
        const at = back(p);
        return { east: at.east + by.east, north: at.north + by.north };
      };
      return {
        ...thing,
        at: moved(thing.at),
        footM: thing.footM + lineUp.lift,
        outline: thing.outline?.map(moved) ?? null,
      };
    };
    const own = ownBuildingsOf(grids, straight, lineUp).map((building) => building.outline);
    const reading = {
      areas: grids.areas,
      buildings: grids.buildings,
      own,
      roofs: straight.map((roof, i) => ({
        id: roof.id,
        corners: roof.corners.map(toMap),
        topM: (scene.levels[i]?.topM ?? 0) - lineUp.lift,
      })),
      place: pin,
      year: new Date().getUTCFullYear(),
    };
    // A sight on screen, in the map's own places and heights.
    const sightOnMap = (sight: SightAt) => (heightM: number) => {
      const at = sight(heightM + lineUp.lift);
      return at === null ? null : toMap(at);
    };
    // A point on a roof on screen, at that roof's straight-down place on the map.
    const onMap = (at: GroundPoint, roof: number) => {
      const by = shift(roofs[roof]?.id ?? null);
      return toMap({ east: at.east - by.east, north: at.north - by.north });
    };
    return { reading, onMap, toMap, shown, sightOnMap };
  }, [read.kind, grids, lineUp, roofs, straight, scene.levels, pin]);
  const found = useMemo((): FoundRead => {
    // A read still out, or failed (the site data's own note says why): nothing to say yet.
    if (read.kind === 'loading' || read.kind === 'failed') return LOADING;
    if (finder === null) return EMPTY;
    if (!here) return LOADING;
    return { kind: 'ready', value: foundObjectsOf(finder.reading).map(finder.shown) };
  }, [here, read.kind, finder]);
  const readers = useMemo(() => {
    if (finder === null) return { bumpAt: null, buildingAt: null, groundAt: NO_GROUND };
    const bump: BumpReader = (at, roof) => {
      const thing = bumpAt(finder.reading, finder.onMap(at, roof));
      return thing === null ? null : finder.shown(thing);
    };
    const building: BuildingReader = (sight) => {
      const block = buildingAt(finder.reading, finder.sightOnMap(sight));
      return block === null ? null : finder.shown(block);
    };
    // A neighbour's block stands on the scan's ground of the building under it.
    const ground: GroundReader = (at) => {
      const p = finder.toMap(at);
      const under = finder.reading.buildings.find((b) => pointInside(p, b.outline));
      return under === undefined ? 0 : under.groundM + lineUp.lift;
    };
    return { bumpAt: bump, buildingAt: building, groundAt: ground };
  }, [finder, lineUp.lift]);
  return { found, ...readers };
}

/** No scan: every point stands on the datum. */
const NO_GROUND: GroundReader = () => 0;

/** Each roof's shift from its straight-down place to its place on screen, by id; none off a roof. */
function roofShiftsOf(shown: readonly Roof[], straight: readonly Roof[]) {
  const from = new Map(straight.map((roof) => [roof.id, roof.corners[0]]));
  return (roofId: string | null): GroundPoint => {
    const to = shown.find((roof) => roof.id === roofId)?.corners[0];
    const was = roofId === null ? undefined : from.get(roofId);
    if (to === undefined || was === undefined) return { east: 0, north: 0 };
    return { east: to.east - was.east, north: to.north - was.north };
  };
}
