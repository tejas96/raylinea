import { Inject, Injectable } from '@nestjs/common';
import type { SiteDataWire, SkyPictureWire } from '@raylinea/contracts';
import { type BuildingAnswer, ROOF_DATA_PORT, type RoofDataPort } from '@raylinea/contracts';
import type { Coordinate, GroundPoint, SiteDataGap } from '@raylinea/domain';
import {
  CALL_RADIUS_MAX_M,
  PLAIN_RADIUS_MAX_M,
  RADIUS_STEP_M,
  SKYLINE_STEP_DEG,
  skylineFromSouthBearings,
} from '@raylinea/domain/studio-kernel';
import { PinoLogger } from 'nestjs-pino';
import { z } from 'zod';
import type { LeadReader } from '../crm/crm.public';
import { FileCacheService } from '../file/file.public';
import { AskOnce } from './internal/ask-once';
import { PerMinuteCap } from './internal/per-minute-cap';
import { type HeightsAnswer, noHeights, outlinesAnswerOf } from './internal/site-data-answer';
import {
  fresh,
  type KeptBuilding,
  type KeptHeightMap,
  type KeptSkyShare,
  keptBuildingSchema,
  keptHeightMapOf,
  keptHeightMapSchema,
  keptHorizonSchema,
  keptNoMapSchema,
  keptSkyShareSchema,
  keptVersion,
  keys,
  snapped,
} from './internal/site-data-kept';
import { answerOf, type MapCall, SiteDataStore } from './internal/site-data-near';
import {
  BUILDING_OUTLINE_SOURCE,
  type BuildingOutlineSource,
  FAR_HORIZON_SOURCE,
  type FarHorizonSource,
} from './internal/site-surrounds';
import { keptStraightDownAt } from './internal/straight-down';

/**
 * The openings one person may ask Google for in a minute. Each opening of a new place is billed,
 * so a reload loop is capped: past it the studio opens on the market's floors and says the data
 * did not answer. A place kept from an earlier opening costs nothing and counts nothing; a campus
 * opening asks for each of its roofs and counts once.
 */
const OPENINGS_PER_MINUTE = 12;
/** OpenStreetMap's buildings are asked this far round the pin. */
const OUTLINES_RADIUS_M = 100;
const TENTHS = 10;

/** One opening's facts every source call reads and adds to. */
export interface CallFacts {
  readonly reader: LeadReader;
  readonly now: number;
  readonly gaps: Set<SiteDataGap>;
  readonly billed: { calls: number };
  /** The answers served from what was kept for another point or another call. */
  readonly nearby: { calls: number };
  /** Whether this opening may ask Google; unset until its first ask. */
  mayAsk?: boolean;
}

/**
 * Each source of a site's data, read through the place's kept answers: a
 * kept answer under 30 days old is served and costs nothing — the one kept for this point or call,
 * else one kept nearby that Google would answer the same; otherwise the source is asked — a billed
 * one only within the person's cap — and its answer kept and listed. A source that does not answer
 * adds its gap and answers nothing; no opening ever waits on one.
 */
@Injectable()
export class StudioSiteSources {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(ROOF_DATA_PORT) private readonly roofData: RoofDataPort,
    @Inject(FAR_HORIZON_SOURCE) private readonly horizons: FarHorizonSource,
    @Inject(BUILDING_OUTLINE_SOURCE) private readonly outlines: BuildingOutlineSource,
    @Inject(FileCacheService) kept: FileCacheService,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(StudioSiteSources.name);
    this.store = new SiteDataStore(kept, logger);
  }

  private readonly store: SiteDataStore;

  /**
   * Google's straight-down picture round the pin, from the height map kept for the pin's call, as
   * far as the site shows round `roofs`; none where no map with a picture is kept — it is never
   * asked for on its own.
   */
  straightDownAt(
    pin: Coordinate,
    now: number,
    roofs: readonly (readonly GroundPoint[])[],
  ): Promise<SkyPictureWire> {
    return keptStraightDownAt(this.store, pin, now, roofs);
  }

  /** Notes which kept map covers the pin, for its straight-down picture. */
  async notePinMap(pin: Coordinate, key: string, now: number): Promise<void> {
    await this.store.keep(keys.pinMap(pin), { v: keptVersion, keptAt: now, key });
  }

  get heightsSetUp(): boolean {
    return this.roofData.setUp;
  }

  private readonly openings = new PerMinuteCap(OPENINGS_PER_MINUTE);

  private readonly asked = new AskOnce();

  /** Whether this opening may ask Google: decided at its first ask, the same for every other. */
  private mayAsk(call: CallFacts): boolean {
    if (call.mayAsk === undefined) call.mayAsk = this.openings.take(call.reader.actorId, call.now);
    if (!call.mayAsk) call.gaps.add('capped');
    return call.mayAsk;
  }

  /**
   * Google's building at a point: kept for this point, else kept for another point on the same
   * building, else asked, else `null` (said in the gaps).
   */
  buildingAt(at: Coordinate, call: CallFacts): Promise<BuildingAnswer | null> {
    const key = keys.building(at);
    return this.asked.run(key, call.gaps, () => this.buildingFor(key, at, call));
  }

  private async buildingFor(
    key: string,
    at: Coordinate,
    call: CallFacts,
  ): Promise<BuildingAnswer | null> {
    const kept = await this.store.read(key, keptBuildingSchema);
    if (kept !== null && fresh(kept, call.now)) {
      if (kept.answer === null) return null;
      await this.store.listBuilding(key, kept.answer, kept.keptAt, call);
      return answerOf(kept.answer);
    }
    const near = await this.store.buildingNear(at, call);
    if (near !== null) {
      call.nearby.calls += 1;
      return answerOf(near.answer);
    }
    if (!this.mayAsk(call)) return null;
    try {
      const answer = await this.roofData.buildingAt(at, billedTo(call));
      const keptAnswer = answer === null ? null : { ...answer, faces: [...answer.faces] };
      await this.store.keep(key, {
        v: keptVersion,
        keptAt: call.now,
        answer: keptAnswer,
      } satisfies KeptBuilding);
      if (keptAnswer !== null) await this.store.listBuilding(key, keptAnswer, call.now, call);
      return answer;
    } catch (error) {
      this.logger.warn(
        { reason: (error as Error).message },
        'Google’s building data did not answer',
      );
      call.gaps.add('heights_not_answered');
      return null;
    }
  }

  /**
   * Google's height map for a group, and the key it is kept under: the map kept for today's call;
   * else one kept for the same middle asked wider, or one kept nearby that holds the call's whole
   * area — whatever its size, so a design never pays twice for ground it holds; else asked (wide,
   * away from the pin), read and kept.
   */
  async heightMapFor(
    call: MapCall,
    facts: CallFacts,
  ): Promise<{ key: string; map: KeptHeightMap } | null> {
    // Google bills a call, not its size: a far group's map is asked at least 100 m wide, so a roof
    // moved or drawn further off is still inside it; the pin's plain map a step wider than it needs,
    // so the next roof drawn outward is still inside it too. A sharp map stays at its 60 m. The
    // site's datum is the pin's building's ground (`siteDatumOf`), so no map's size moves it.
    const wideM = call.sharpest
      ? call.radiusM
      : call.ownMiddle
        ? Math.min(call.radiusM + RADIUS_STEP_M, PLAIN_RADIUS_MAX_M)
        : Math.max(call.radiusM, CALL_RADIUS_MAX_M);
    let none = false;
    for (const radiusM of new Set([call.radiusM, wideM])) {
      const key = keys.heightMap(call.at, radiusM, call.sharpest);
      const kept = await this.store.read(key, z.union([keptNoMapSchema, keptHeightMapSchema]));
      if (kept === null || !fresh(kept, facts.now)) continue;
      if ('none' in kept) {
        none = true;
        continue;
      }
      await this.store.listMap(key, kept, { radiusM, sharpest: call.sharpest }, facts);
      return { key, map: kept };
    }
    if (none) {
      facts.gaps.add('heights_not_covered');
      return null;
    }
    const near = await this.store.mapNear(call, facts);
    if (near !== null) {
      facts.nearby.calls += 1;
      return near;
    }
    const key = keys.heightMap(call.at, wideM, call.sharpest);
    const map = await this.asked.run(key, facts.gaps, async () => {
      const read = await this.heightMapAt(call.at, wideM, call.sharpest, key, facts);
      if (read !== null) {
        await this.store.listMap(key, read, { radiusM: wideM, sharpest: call.sharpest }, facts);
      }
      return read;
    });
    return map === null ? null : { key, map };
  }

  /** Google's height map round a call's middle, asked, read and kept; else `null`. */
  private async heightMapAt(
    at: Coordinate,
    radiusM: number,
    sharpest: boolean,
    key: string,
    call: CallFacts,
  ): Promise<KeptHeightMap | null> {
    if (!this.mayAsk(call)) return null;
    try {
      const answer = await this.roofData.heightMapAt(at, radiusM, sharpest, billedTo(call));
      if (answer === null) {
        call.gaps.add('heights_not_covered');
        await this.store.keep(key, { v: keptVersion, keptAt: call.now, none: true });
        return null;
      }
      const started = Date.now();
      const read = await keptHeightMapOf(at, answer, call.now);
      this.logger.info({ readMs: Date.now() - started, radiusM }, 'a height map was read');
      if (read === null) {
        call.gaps.add('heights_not_covered');
        await this.store.keep(key, { v: keptVersion, keptAt: call.now, none: true });
        return null;
      }
      await this.store.keep(key, read);
      return read;
    } catch (error) {
      this.logger.warn({ reason: (error as Error).message }, 'Google’s height map did not answer');
      call.gaps.add('heights_not_answered');
      return null;
    }
  }

  /** Where Google has no height map: OpenStreetMap's buildings round the pin, else none. */
  async outlinesOf(pin: Coordinate, gaps: Set<SiteDataGap>): Promise<HeightsAnswer> {
    if (!this.outlines.setUp) return noHeights();
    try {
      return outlinesAnswerOf(pin, await this.outlines.outlinesNear(pin, OUTLINES_RADIUS_M));
    } catch (error) {
      this.logger.warn(
        { reason: (error as Error).message },
        'the building outlines did not answer',
      );
      gaps.add('outlines_not_answered');
      return noHeights();
    }
  }

  /** The far hills: kept, else asked of PVGIS; `null` over the sea or when it did not answer. */
  async farHorizonOf(
    pin: Coordinate,
    now: number,
    gaps: Set<SiteDataGap>,
  ): Promise<SiteDataWire['farHorizon']> {
    const at = snapped(pin);
    const key = keys.horizon(at);
    let kept = await this.store.read(key, keptHorizonSchema);
    if (kept === null || !fresh(kept, now)) {
      try {
        const points = await this.horizons.horizonAt(at);
        kept = { v: keptVersion, keptAt: now, points: points === null ? null : [...points] };
        await this.store.keep(key, kept);
      } catch (error) {
        this.logger.warn({ reason: (error as Error).message }, 'the far horizon did not answer');
        gaps.add('horizon_not_answered');
        return null;
      }
    }
    const skyline =
      kept.points === null ? null : skylineFromSouthBearings(kept.points, SKYLINE_STEP_DEG);
    return skyline === null
      ? null
      : {
          stepDeg: skyline.stepDeg,
          elevationsDeg: skyline.elevationsDeg.map((angle) => Math.round(angle * TENTHS) / TENTHS),
        };
  }

  /**
   * The sky's share of a level roof's light at the place: kept, else asked of PVGIS; `null` over
   * the sea or when it did not answer — the studio then assumes 20 %, said nowhere (no provenance
   * mark in the studio).
   */
  async skyShareOf(pin: Coordinate, now: number): Promise<number | null> {
    const key = keys.skyShare(snapped(pin));
    const kept = await this.store.read(key, keptSkyShareSchema);
    if (kept !== null && fresh(kept, now)) return kept.share;
    try {
      const share = await this.horizons.skyShareAt(snapped(pin));
      await this.store.keep(key, { v: keptVersion, keptAt: now, share } satisfies KeptSkyShare);
      return share;
    } catch (error) {
      this.logger.warn({ reason: (error as Error).message }, 'PVGIS’s sky share did not answer');
      return null;
    }
  }
}

/** Counts each call Google bills against the opening, whatever then comes of its answer. */
const billedTo = (call: CallFacts) => () => {
  call.billed.calls += 1;
};
