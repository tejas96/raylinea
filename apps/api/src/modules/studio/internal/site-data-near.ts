import type { CoordinateBox } from '@raylinea/contracts';
import { type Coordinate, coordinateOf, groundOf } from '@raylinea/domain';
import type { PinoLogger } from 'nestjs-pino';
import { z } from 'zod';
import type { FileCacheService } from '../../file/file.public';
import {
  answersWithin,
  buildingAtPoint,
  type KeptAnswer,
  metresApart,
  pointBox,
} from './site-data-buildings';
import {
  fresh,
  heightMapReadAgain,
  type KeptHeightMap,
  type KeptNoMap,
  keptBuildingSchema,
  keptHeightMapSchema,
  keptNearSchema,
  keptNoMapSchema,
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

/** One opening of a design: what it reads is read once, and every age is told at its moment. */
interface Opening {
  readonly now: number;
}
type MapLine = Extract<NearLine, { kind: 'map' }>;

const keptMapSchema = z.union([keptNoMapSchema, keptHeightMapSchema]);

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

/** Whether a map asked `radiusM` round its middle can hold `reachM` round `at`, before it is read. */
function lineMayHold(line: MapLine, at: Coordinate, reachM: number): boolean {
  const by = groundOf(line.middle, at);
  return Math.abs(by.east) + reachM <= line.radiusM && Math.abs(by.north) + reachM <= line.radiusM;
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
  /** The maps being read again: a design's scan and its picture ask for one map at once. */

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

  /**
   * A kept height map in true metres, or the word that Google holds none; `null` as `read` gives it.
   * One a release before kept is read again from its own files, once an opening: Google is not asked.
   * It is not kept again: the store counts an object's 30 days from its last write, and Google's end at
   * the first. One past them comes as it was kept, for its reader to refuse.
   */
  async mapAt(key: string, opening: Opening): Promise<KeptHeightMap | KeptNoMap | null> {
    const kept = await this.read(key, keptMapSchema);
    if (kept === null || 'none' in kept || kept.trueMetres === true) return kept;
    if (!fresh(kept, opening.now)) return kept;
    return this.once(opening, `again:${key}`, () => this.readAgain(kept));
  }

  /** The map read again; as it was kept where its files cannot be, 6 cm off at 10 m from its middle. */
  private async readAgain(kept: KeptHeightMap): Promise<KeptHeightMap> {
    try {
      const read = await heightMapReadAgain(kept);
      if (read === null) throw new Error('its files hold no ground');
      return read;
    } catch (error) {
      this.logger.warn(
        { reason: (error as Error).message },
        'a kept height map could not be read again',
      );
      return kept;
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
        (!call.ownMiddle || metresApart(line.middle, call.at) <= SAME_PLACE_M),
    );
    for (const { key } of lines) {
      const map = await this.once(opening, key, () => this.mapAt(key, opening));
      if (
        map !== null &&
        !('none' in map) &&
        fresh(map, opening.now) &&
        mapHolds(map, call.at, reachM)
      ) {
        return { key, map };
      }
    }
    return null;
  }

  /** Lists a kept building in every square a point it could answer lies in. */
  listBuilding(key: string, answer: KeptAnswer, keptAt: number, opening: Opening): Promise<void> {
    const { box, reachM } = answersWithin(answer);
    const line: NearLine = { kind: 'building', key, keptAt };
    return this.list(squaresOf(box, reachM), line, opening);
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
