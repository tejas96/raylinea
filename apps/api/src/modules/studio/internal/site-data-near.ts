import type { BuildingAnswer, CoordinateBox } from '@raylinea/contracts';
import { type Coordinate, coordinateOf, groundOf } from '@raylinea/domain';
import type { PinoLogger } from 'nestjs-pino';
import type { z } from 'zod';
import type { FileCacheService } from '../../file/file.public';
import {
  fresh,
  type KeptBuilding,
  type KeptHeightMap,
  keptBuildingSchema,
  keptHeightMapSchema,
  keptNearSchema,
  keptVersion,
  keys,
  type NearLine,
  type Square,
  squareOf,
} from './site-data-kept';

/**
 * The kept answers of a place, and the place lists that say what is kept near each square:
 * a roof moved on its building, or a group moved inside a map already
 * fetched, is served what is kept, so Google is asked once a building and once an area.
 */

/** Google answers the building whose middle is nearest a point, and none past about 50 m. */
const BUILDING_REACH_M = 50;
/** Two answers whose middles lie this close are one building: Google gives a building one middle. */
const SAME_BUILDING_M = 0.5;
/** A kept map serves a call made elsewhere when it holds the call's whole area, to this inside. */
const EDGE_M = 1;
/** Two calls' middles this close are one place: the same snapped point, asked at two sizes. */
const SAME_PLACE_M = 1;

/** Where today's rule asks a group's height map, and which kept maps may serve it instead. */
export interface MapCall {
  readonly at: Coordinate;
  readonly radiusM: number;
  readonly sharpest: boolean;
  /**
   * The pin's group: asked at its own size, which already holds the property and 50 m round it,
   * where a far group is asked wider; served only by a map asked round its own place.
   */
  readonly ownMiddle: boolean;
}

type KeptAnswer = NonNullable<KeptBuilding['answer']>;
/** One opening of a design: what it reads is read once, and every age is told at its moment. */
interface Opening {
  readonly now: number;
}
type MapLine = Extract<NearLine, { kind: 'map' }>;

const pointBox = (at: Coordinate): CoordinateBox => ({ southWest: at, northEast: at });

const metresApart = (a: Coordinate, b: Coordinate) => {
  const by = groundOf(a, b);
  return Math.hypot(by.east, by.north);
};

export const boxHolds = (box: CoordinateBox, at: Coordinate) =>
  at.latitude >= box.southWest.latitude &&
  at.latitude <= box.northEast.latitude &&
  at.longitude >= box.southWest.longitude &&
  at.longitude <= box.northEast.longitude;

/** Every square a box, `marginM` wider on each side, touches. */
function squaresOf(box: CoordinateBox, marginM: number): Square[] {
  const from = squareOf(coordinateOf(box.southWest, { east: -marginM, north: -marginM }));
  const to = squareOf(coordinateOf(box.northEast, { east: marginM, north: marginM }));
  const found: Square[] = [];
  for (let north = from.north; north <= to.north; north += 1) {
    for (let east = from.east; east <= to.east; east += 1) found.push({ north, east });
  }
  return found;
}

/** A kept answer as the port's: an answer kept before boxes were kept holds only its middles. */
export const answerOf = (kept: KeptAnswer): BuildingAnswer => ({
  ...kept,
  box: kept.box ?? pointBox(kept.middle),
  faces: kept.faces.map((face) => ({ ...face, box: face.box ?? pointBox(face.middle) })),
  reply: kept.reply ?? null,
});

/**
 * Google's answer for a point, from the buildings kept near it: the one whose middle is nearest,
 * within 50 m, and only when the point lies on one of its faces. Google answers the building whose
 * middle is nearest, so a point on that building's faces is answered the same building again.
 */
function buildingAtPoint<T extends { readonly answer: KeptAnswer }>(
  at: Coordinate,
  kept: readonly T[],
): T | null {
  let nearest: T | null = null;
  let nearestM = BUILDING_REACH_M;
  for (const one of kept) {
    const away = metresApart(at, one.answer.middle);
    if (away <= nearestM) {
      nearest = one;
      nearestM = away;
    }
  }
  if (nearest === null) return null;
  // A building kept for several points is kept several times, some before boxes were kept.
  const middle = nearest.answer.middle;
  return (
    kept.find(
      (one) =>
        metresApart(middle, one.answer.middle) < SAME_BUILDING_M &&
        one.answer.faces.some((face) => face.box !== undefined && boxHolds(face.box, at)),
    ) ?? null
  );
}

/** Whether a map asked `radiusM` round its middle can hold `reachM` round `at`, before it is read. */
function lineMayHold(line: MapLine, at: Coordinate, reachM: number): boolean {
  const by = groundOf(line.middle, at);
  return Math.abs(by.east) + reachM <= line.radiusM && Math.abs(by.north) + reachM <= line.radiusM;
}

/** Whether two calls' middles are one place. */
function samePlace(a: Coordinate, b: Coordinate): boolean {
  const by = groundOf(a, b);
  return Math.hypot(by.east, by.north) <= SAME_PLACE_M;
}

/** Whether a kept map's own grid holds `reachM` round `at`, on every side. */
function mapHolds(map: KeptHeightMap, at: Coordinate, reachM: number): boolean {
  const by = groundOf(map.middle, at);
  const { west, south, stepM, cols, rows } = map.grid;
  return (
    by.east - reachM >= west &&
    by.east + reachM <= west + cols * stepM &&
    by.north - reachM >= south &&
    by.north + reachM <= south + rows * stepM
  );
}

export class SiteDataStore {
  /** What one opening has read, so a list or an answer two roofs share is read once. */
  private readonly reads = new WeakMap<object, Map<string, Promise<unknown>>>();
  /** One write at a time to each place list, so two lines added at once are both kept. */
  private readonly writing = new Map<string, Promise<void>>();

  constructor(
    private readonly kept: FileCacheService,
    private readonly logger: PinoLogger,
  ) {}

  /**
   * A kept answer read and checked against its shape, or `null`: none kept, another version, or an
   * outage of the store — a miss, never an error page.
   */
  async read<T>(key: string, schema: z.ZodType<T>): Promise<T | null> {
    try {
      const read = schema.safeParse(await this.kept.read(key));
      return read.success ? read.data : null;
    } catch (error) {
      this.logger.warn(
        { reason: (error as Error).message },
        'the kept site data could not be read',
      );
      return null;
    }
  }

  async keep(key: string, value: unknown): Promise<void> {
    try {
      await this.kept.keep(key, value);
    } catch (error) {
      this.logger.warn({ reason: (error as Error).message }, 'the site data could not be kept');
    }
  }

  private once<T>(opening: Opening, key: string, read: () => Promise<T>): Promise<T> {
    let made = this.reads.get(opening);
    if (made === undefined) {
      made = new Map();
      this.reads.set(opening, made);
    }
    const before = made.get(key);
    if (before !== undefined) return before as Promise<T>;
    const reading = read();
    made.set(key, reading);
    return reading;
  }

  private async linesAt(square: Square, opening: Opening): Promise<NearLine[]> {
    const key = keys.near(square);
    const list = await this.once(opening, key, () => this.read(key, keptNearSchema));
    return (list?.lines ?? []).filter((line) => fresh(line, opening.now));
  }

  /** Google's building for a point, kept for another point on the same building; else `null`. */
  async buildingNear(
    at: Coordinate,
    opening: Opening,
  ): Promise<{ key: string; answer: KeptAnswer } | null> {
    const lines = (await this.linesAt(squareOf(at), opening)).filter(
      (line) => line.kind === 'building',
    );
    const read = await Promise.all(
      lines.map(async ({ key }) => ({
        key,
        kept: await this.once(opening, key, () => this.read(key, keptBuildingSchema)),
      })),
    );
    const known = read.flatMap(({ key, kept }) =>
      kept !== null && kept.answer !== null && fresh(kept, opening.now)
        ? [{ key, answer: kept.answer }]
        : [],
    );
    return buildingAtPoint(at, known);
  }

  /**
   * A kept map of the same detail whose grid holds all a call would bring; else `null`. The pin's
   * call takes only one asked round its own place, whatever its size: the straight-down picture the
   * studio lines the map up by is read round a map's own middle.
   */
  async mapNear(
    call: MapCall,
    opening: Opening,
  ): Promise<{ key: string; map: KeptHeightMap } | null> {
    const reachM = call.radiusM - EDGE_M;
    const lines = (await this.linesAt(squareOf(call.at), opening)).filter(
      (line): line is MapLine =>
        line.kind === 'map' &&
        line.sharpest === call.sharpest &&
        lineMayHold(line, call.at, reachM) &&
        (!call.ownMiddle || samePlace(line.middle, call.at)),
    );
    for (const { key } of lines) {
      const map = await this.once(opening, key, () => this.read(key, keptHeightMapSchema));
      if (map !== null && fresh(map, opening.now) && mapHolds(map, call.at, reachM)) {
        return { key, map };
      }
    }
    return null;
  }

  /** Lists a kept building in every square a point it could answer lies in. */
  listBuilding(key: string, answer: KeptAnswer, keptAt: number, opening: Opening): Promise<void> {
    const box = answer.box ?? pointBox(answer.middle);
    const round: CoordinateBox = {
      southWest: {
        latitude: Math.min(box.southWest.latitude, answer.middle.latitude),
        longitude: Math.min(box.southWest.longitude, answer.middle.longitude),
      },
      northEast: {
        latitude: Math.max(box.northEast.latitude, answer.middle.latitude),
        longitude: Math.max(box.northEast.longitude, answer.middle.longitude),
      },
    };
    const line: NearLine = { kind: 'building', key, keptAt };
    return this.list(squaresOf(round, BUILDING_REACH_M), line, opening);
  }

  /** Lists a kept map, asked `radiusM` round its middle, in every square it covers. */
  listMap(
    key: string,
    map: KeptHeightMap,
    asked: { readonly radiusM: number; readonly sharpest: boolean },
    opening: Opening,
  ): Promise<void> {
    const line: NearLine = { kind: 'map', key, keptAt: map.keptAt, middle: map.middle, ...asked };
    return this.list(squaresOf(pointBox(map.middle), asked.radiusM), line, opening);
  }

  /** Adds a line to each square's list that does not hold it yet. */
  private async list(squares: readonly Square[], line: NearLine, opening: Opening): Promise<void> {
    await Promise.all(
      squares.map(async (square) => {
        const held = await this.linesAt(square, opening);
        if (held.some((one) => one.key === line.key && one.keptAt === line.keptAt)) return;
        await this.add(keys.near(square), line, opening.now);
      }),
    );
  }

  /**
   * Adds a line to a place list, read again first: the line kept for the same key is replaced and
   * lines past 30 days are dropped. A list that cannot be read, or is of another shape, is left as
   * it is. Two api instances adding to one list at once may lose a line: that answer is then asked
   * of Google again, never served wrong.
   */
  private add(key: string, line: NearLine, now: number): Promise<void> {
    const write = async () => {
      let raw: unknown;
      try {
        raw = await this.kept.read(key);
      } catch (error) {
        this.logger.warn({ reason: (error as Error).message }, 'a place list could not be read');
        return;
      }
      const read = keptNearSchema.safeParse(raw);
      // A list of another version is another release's: it is left whole, never cut to one line.
      if (raw !== null && !read.success) return;
      const lines = (read.success ? read.data.lines : []).filter(
        (one) => one.key !== line.key && fresh(one, now),
      );
      await this.keep(key, { v: keptVersion, lines: [...lines, line] });
    };
    const next = (this.writing.get(key) ?? Promise.resolve()).then(write);
    this.writing.set(key, next);
    return next.finally(() => {
      if (this.writing.get(key) === next) this.writing.delete(key);
    });
  }
}
