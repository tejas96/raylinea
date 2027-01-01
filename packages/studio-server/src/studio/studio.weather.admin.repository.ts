import { Inject, Injectable } from '@nestjs/common';
import {
  coastline,
  type Db,
  type DbTransaction,
  siteWeather,
  stormPoint,
  type WeatherTable,
  weatherTableLoad,
} from '@raylinea/db/studio';
import { ADMIN_DB } from '@raylinea/server/db/admin.token';
import { inArray, sql } from 'drizzle-orm';
import type { CoastRow } from './internal/coast-load';
import type { StormRow } from './internal/storm-rows';
import {
  type KeptAnswer,
  keptAnswerSchema,
  type WeatherPlace,
  type WeatherSourceName,
} from './internal/weather-source';

const excluded = (column: { name: string }) => sql.raw(`excluded."${column.name}"`);

/**
 * Rows in one statement: Postgres takes at most 65,535 values in one, and a storm point has nine,
 * so a batch of 10,000 goes in two.
 */
const ROWS_A_STATEMENT = 5_000;

function* piecesOf<T>(rows: readonly T[]): Generator<T[]> {
  for (let at = 0; at < rows.length; at += ROWS_A_STATEMENT) {
    yield rows.slice(at, at + ROWS_A_STATEMENT);
  }
}

/** The day a table was loaded, kept in the load's own transaction. */
async function loadedNow(tx: DbTransaction, table: WeatherTable): Promise<void> {
  const loadedAt = new Date();
  await tx
    .insert(weatherTableLoad)
    .values({ tableName: table, loadedAt })
    .onConflictDoUpdate({ target: weatherTableLoad.tableName, set: { loadedAt } });
}

/**
 * Writes the studio's weather tables: global reference data the runtime role may only
 * read, so the server's own fill and loads write it on the admin path.
 */
@Injectable()
export class StudioWeatherAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /**
   * A source's answer for a place, kept a year: one asked again writes over the old. An answer that
   * would not read back is refused, so it is never kept and asked again at every view.
   */
  async keep(place: WeatherPlace, source: WeatherSourceName, answer: KeptAnswer, askedAt: Date) {
    keptAnswerSchema.parse(answer);
    await this.db
      .insert(siteWeather)
      .values({
        latitude: place.latitude,
        longitude: place.longitude,
        source,
        fact: answer.fact,
        value: answer.value,
        askedAt,
      })
      .onConflictDoUpdate({
        target: [siteWeather.latitude, siteWeather.longitude, siteWeather.source, siteWeather.fact],
        set: { value: excluded(siteWeather.value), askedAt: excluded(siteWeather.askedAt) },
      });
  }

  /**
   * A file's storm points, in one transaction, so a view sees all of a load or none of it. Each storm
   * the file holds is put in afresh, its old points gone first: a reanalysis that moves a storm's
   * points to new hours leaves none of the old ones beside them. A file that yields no point fails,
   * and the table stays as it was. Answers how many points it wrote.
   */
  keepStorms(batches: AsyncIterable<readonly StormRow[]>): Promise<number> {
    const changed = ['name', 'latitude', 'longitude', 'windKt', 'agency', 'basin', 'cell'] as const;
    return this.db.transaction(async (tx) => {
      const cleared = new Set<string>();
      let written = 0;
      for await (const batch of batches) {
        // A storm's points may run on into the next batch: it is cleared once, before its first.
        const fresh = [...new Set(batch.map((point) => point.stormId))].filter(
          (stormId) => !cleared.has(stormId),
        );
        for (const ids of piecesOf(fresh)) {
          await tx.delete(stormPoint).where(inArray(stormPoint.stormId, ids));
        }
        for (const stormId of fresh) cleared.add(stormId);
        for (const piece of piecesOf(batch)) {
          const rows = await tx
            .insert(stormPoint)
            .values(piece)
            .onConflictDoUpdate({
              target: [stormPoint.stormId, stormPoint.at],
              set: Object.fromEntries(changed.map((key) => [key, excluded(stormPoint[key])])),
            })
            .returning({ cell: stormPoint.cell });
          written += rows.length;
        }
      }
      if (written === 0) throw new Error('the storm file yielded no point: nothing was loaded');
      await loadedNow(tx, 'storm_point');
      return written;
    });
  }

  /**
   * The whole coastline put in afresh, in one transaction: a view sees the old coast or the new one,
   * never half of either. A cell met again in a later batch gets the new pieces beside its own. A
   * coast file that yields no cell fails, and the old coast stays. Answers how many cells it holds.
   */
  replaceCoast(batches: AsyncIterable<readonly CoastRow[]>): Promise<number> {
    return this.db.transaction(async (tx) => {
      await tx.delete(coastline);
      const cells = new Set<string>();
      for await (const batch of batches) {
        for (const piece of piecesOf(batch)) {
          await tx
            .insert(coastline)
            .values(piece.map((row) => ({ ...row, lines: [...row.lines] })))
            .onConflictDoUpdate({
              target: [coastline.level, coastline.cell],
              set: { lines: sql`${coastline.lines} || ${excluded(coastline.lines)}` },
            });
        }
        for (const row of batch) cells.add(`${row.level}:${row.cell}`);
      }
      if (cells.size === 0) throw new Error('the coast file yielded no cell: the old coast stays');
      await loadedNow(tx, 'coastline');
      return cells.size;
    });
  }
}
