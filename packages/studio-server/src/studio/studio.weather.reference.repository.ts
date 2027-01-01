import { Inject, Injectable } from '@nestjs/common';
import { coastline, type Db, siteWeather, stormPoint, weatherTableLoad } from '@raylinea/db/studio';
import type { CoastLevel } from '@raylinea/domain';
import { REFERENCE_DB } from '@raylinea/server/db/reference.token';
import { and, eq, gte, inArray, lt } from 'drizzle-orm';
import type { StormAt } from './internal/weather-near';
import type { WeatherPlace } from './internal/weather-source';

/**
 * A storm point older than this many years comes from the history since 1980 alone: the weekly
 * refresh's file holds the last three years.
 */
const HISTORY_BEFORE_YEARS = 4;

/** One kept answer of a source for a place, as stored: the api parses `value` by its fact. */
export interface KeptRow {
  readonly source: string;
  readonly fact: string;
  readonly value: unknown;
  readonly askedAt: Date;
}

/**
 * The studio's weather tables, read. No tenant predicate, and that is correct: a place
 * on the map, a cyclone's track and the coast belong to no company and hold nothing of one.
 */
@Injectable()
export class StudioWeatherReferenceRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(REFERENCE_DB) private readonly db: Db) {}

  keptAt(place: WeatherPlace): Promise<readonly KeptRow[]> {
    return this.db
      .select({
        source: siteWeather.source,
        fact: siteWeather.fact,
        value: siteWeather.value,
        askedAt: siteWeather.askedAt,
      })
      .from(siteWeather)
      .where(
        and(eq(siteWeather.latitude, place.latitude), eq(siteWeather.longitude, place.longitude)),
      );
  }

  stormsIn(cells: readonly number[], since: Date): Promise<readonly StormAt[]> {
    return this.db
      .select({
        stormId: stormPoint.stormId,
        name: stormPoint.name,
        at: stormPoint.at,
        latitude: stormPoint.latitude,
        longitude: stormPoint.longitude,
        windKt: stormPoint.windKt,
        agency: stormPoint.agency,
      })
      .from(stormPoint)
      .where(and(inArray(stormPoint.cell, [...cells]), gte(stormPoint.at, since)));
  }

  async coastIn(level: CoastLevel, cells: readonly number[]): Promise<readonly string[]> {
    const rows = await this.db
      .select({ lines: coastline.lines })
      .from(coastline)
      .where(and(eq(coastline.level, level), inArray(coastline.cell, [...cells])));
    return rows.flatMap((row) => row.lines);
  }

  /**
   * Whether the storm table holds its history since 1980: a point older than the weekly refresh's
   * file reaches. That load writes in one transaction, so one such point means all of it.
   */
  async hasStormHistory(now: Date): Promise<boolean> {
    const before = new Date(now);
    before.setUTCFullYear(before.getUTCFullYear() - HISTORY_BEFORE_YEARS);
    const old = await this.db
      .select({ cell: stormPoint.cell })
      .from(stormPoint)
      .where(lt(stormPoint.at, before))
      .limit(1);
    return old.length > 0;
  }

  /** Whether the coastline is loaded: its load replaces it whole in one transaction, never empty. */
  async hasCoast(): Promise<boolean> {
    return (await this.db.select({ cell: coastline.cell }).from(coastline).limit(1)).length > 0;
  }

  /** When the storm table and the coast were last loaded; `null` for one never loaded. */
  async loadedAt(): Promise<{ readonly storms: Date | null; readonly coast: Date | null }> {
    const rows = await this.db
      .select({ table: weatherTableLoad.tableName, at: weatherTableLoad.loadedAt })
      .from(weatherTableLoad);
    const at = (table: (typeof rows)[number]['table']) =>
      rows.find((row) => row.table === table)?.at ?? null;
    return { storms: at('storm_point'), coast: at('coastline') };
  }
}
