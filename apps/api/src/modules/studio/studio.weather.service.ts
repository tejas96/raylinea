import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { SiteWeatherWire, WeatherFact } from '@raylinea/contracts';
import { coastlineLoadedWorkflow, stormsLoadedWorkflow } from '@raylinea/contracts/workflows';
import type { Coordinate } from '@raylinea/domain';
import { codeFactTablesOf } from '@raylinea/domain/server';
import { PinoLogger } from 'nestjs-pino';
import { TemporalGateway } from '../../common/temporal/temporal.gateway';
import type { LeadReader } from '../crm/crm.public';
import { SettingsService } from '../settings/settings.public';
import { AtMost } from './internal/at-most';
import { PerMinuteCap } from './internal/per-minute-cap';
import { codeFacts } from './internal/weather-code-facts';
import {
  type Answered,
  gustFact,
  quakesFact,
  rainDayFact,
  type StationKept,
  snowFact,
  stationsNear,
  windRoseFact,
} from './internal/weather-facts';
import { type HeatRead, heatFact, heatReadOf, stationsNamed } from './internal/weather-heat';
import { type KeptHeights, stationHeightOf } from './internal/weather-heights';
import { cyclonesNear, cyclonesSince, seaFrom, stormCellsRound } from './internal/weather-near';
import {
  dayOf,
  isWeatherSourceName,
  keptAnswerSchema,
  type Place,
  placeOf,
  WEATHER_SOURCES,
  type WeatherSource,
  type WeatherSourceName,
} from './internal/weather-source';
import { StudioRepository } from './studio.repository';
import { StudioWeatherAdminRepository } from './studio.weather.admin.repository';
import { StudioWeatherReferenceRepository } from './studio.weather.reference.repository';

/** The asks of the outside sources one api process has out at a time. */
const ASKS_AT_ONCE = 5;
/** The places one person may start asking for in a minute. */
const RUNS_PER_MINUTE = 12;
/** An outside answer is asked again once it is this old. */
const KEPT_FOR_MS = 31_536_000_000;
/** A source that failed for a place is left this long before it is asked again. */
const AFTER_FAILURE_MS = 600_000;
/** A table's load is started at most this often, while it stays not loaded. */
const LOAD_AGAIN_MS = 600_000;
/** The first issues logged of a kept answer that no longer reads. */
const ISSUES_LOGGED = 3;

type TableLoad = typeof stormsLoadedWorkflow | typeof coastlineLoadedWorkflow;

/**
 * The weather at a design's site (`T-M05-005`). Facts from our own tables — the code's, the sea, the
 * cyclones — are read from the exact pin at every view. Outside facts are asked for the rounded place
 * once a year, shared by every company there, and the answer never waits for them: the asks go on
 * after it, and the studio asks again while the answer says `asking`. A run lost with its process
 * costs a later ask and nothing else, so it is no durable job, as the sun yield's
 * (`07-integrations.md` §1).
 */
@Injectable()
export class StudioWeatherService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(StudioWeatherReferenceRepository)
    private readonly tables: StudioWeatherReferenceRepository,
    @Inject(StudioWeatherAdminRepository) private readonly keeper: StudioWeatherAdminRepository,
    @Inject(WEATHER_SOURCES) private readonly sources: readonly WeatherSource[],
    @Inject(TemporalGateway) private readonly temporal: TemporalGateway,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(StudioWeatherService.name);
  }

  /** The place and source pairs being asked for now. */
  private readonly running = new Set<string>();
  /** When a place and source pair last failed. */
  private readonly failedAt = new Map<string, number>();
  /** When each table's load was last started, while it was found not loaded. */
  private readonly loadStartedAt = new Map<string, number>();
  /** The tables' loads this process started or joined, while they run. */
  private readonly loading = new Set<string>();
  private readonly turns = new AtMost(ASKS_AT_ONCE);
  private readonly started = new PerMinuteCap(RUNS_PER_MINUTE);

  async weather(reader: LeadReader, designId: string, now = new Date()): Promise<SiteWeatherWire> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw new NotFoundException('No such design.');
    const { pin, area } = facts.site;
    const today = dayOf(now);
    const tables = codeFactTablesOf((await this.settings.packOf(reader.tenantId)).market);
    const place = pin === null ? null : placeOf(pin);
    const kept = place === null ? [] : await this.keptAt(place);
    const rose = kept.find((row) => row.answer.fact === 'wind_rose');
    const quakes = kept.find((row) => row.answer.fact === 'quakes');
    const stations: StationKept[] = kept.flatMap(({ answer, at }) =>
      answer.fact === 'stations' ? answer.value.read.map((station) => ({ ...station, at })) : [],
    );
    const unread = kept.flatMap(({ answer }) =>
      answer.fact === 'stations' ? answer.value.unread : [],
    );
    const farKept = kept.flatMap(({ answer }) => (answer.fact === 'far_air' ? answer.value : []));
    const heightsRow = kept.find((row) => row.answer.fact === 'heights');
    const heights = heightsRow?.answer.fact === 'heights' ? heightsRow.answer.value : null;
    const answered: Answered = new Map(kept.map((row) => [row.source, row.at]));
    const site = {
      pin,
      area,
      tables,
      near: pin === null ? [] : stationsNear(pin, stations),
      unread: pin === null ? [] : stationsNear(pin, unread),
      answered,
      today,
    };
    const heatRead = heatReadOf(site, farKept);
    const heat = heatFact(site, heatRead, heights);
    const askingOutside =
      place !== null &&
      this.asks(reader.actorId, place, kept, heatWantsOf(answered, heatRead, heights), now);
    const own = pin === null ? null : await this.ownFacts(pin, now, today);
    return {
      asking: askingOutside || own?.loading === true,
      asOf: today,
      facts: [
        windRoseFact(
          rose?.answer.fact === 'wind_rose' ? { value: rose.answer.value, at: rose.at } : null,
          today,
        ),
        ...codeFacts(tables, area, today),
        gustFact(site),
        own?.cyclones ?? notLoaded('cyclones', today),
        rainDayFact(site),
        heat,
        snowFact(site.near, heat, today),
        own?.sea ?? notLoaded('sea_km', today),
        quakesFact(
          pin,
          quakes?.answer.fact === 'quakes' ? { value: quakes.answer.value, at: quakes.at } : null,
          today,
        ),
      ],
    };
  }

  /** Every kept answer for the place; one that no longer reads is left out, logged, and asked again. */
  private async keptAt(place: Place) {
    const rows = await this.tables.keptAt(place);
    return rows.flatMap((row) => {
      const read = keptAnswerSchema.safeParse({ fact: row.fact, value: row.value });
      const { source } = row;
      if (read.success && isWeatherSourceName(source)) {
        return [{ source, answer: read.data, askedAt: row.askedAt, at: dayOf(row.askedAt) }];
      }
      this.logger.warn(
        { source: row.source, fact: row.fact, issues: read.error?.issues.slice(0, ISSUES_LOGGED) },
        'a kept weather answer no longer reads: it is asked again',
      );
      return [];
    });
  }

  /**
   * The cyclones and the sea, from our own tables at the exact pin, each "as of" its table's last
   * load; each `null` until its table is loaded, while the load runs.
   */
  private async ownFacts(pin: Coordinate, now: Date, today: string) {
    const [history, coast, loads] = await Promise.all([
      this.tables.hasStormHistory(now),
      this.tables.hasCoast(),
      this.tables.loadedAt(),
    ]);
    if (!history) this.load(stormsLoadedWorkflow, () => this.tables.hasStormHistory(new Date()));
    if (!coast) this.load(coastlineLoadedWorkflow, () => this.tables.hasCoast());
    const loadedOn = (at: Date | null) => (at === null ? today : dayOf(at));
    const cyclones: WeatherFact = history
      ? {
          key: 'cyclones',
          value: cyclonesNear(
            pin,
            await this.tables.stormsIn(stormCellsRound(pin), cyclonesSince()),
          ),
          source: CYCLONES_SOURCE,
          at: loadedOn(loads.storms),
          // Each point carries one agency's wind; IBTrACS itself is one source.
          oneSource: true,
        }
      : notLoaded('cyclones', today);
    const sea: WeatherFact = coast
      ? {
          key: 'sea_km',
          value: await seaFrom(pin, (level, cells) => this.tables.coastIn(level, cells)),
          source: SEA_SOURCE,
          at: loadedOn(loads.coast),
          oneSource: true,
        }
      : notLoaded('sea_km', today);
    const loading =
      (!history && this.loading.has(stormsLoadedWorkflow.name)) ||
      (!coast && this.loading.has(coastlineLoadedWorkflow.name));
    return { cyclones, sea, loading };
  }

  /**
   * Starts a table's load, or joins the one running, at most once in a while, and follows it while
   * it runs. A load that did not start, or failed, is logged and tried by a later view; one that
   * ended with its table still not loaded — a finished run Temporal still holds, after the database
   * was rebuilt — is logged too, as its id starts again only once Temporal forgets the run.
   */
  private load(workflow: TableLoad, stillMissing: () => Promise<boolean>): void {
    if (this.loading.has(workflow.name)) return;
    const last = this.loadStartedAt.get(workflow.name) ?? 0;
    if (Date.now() - last < LOAD_AGAIN_MS) return;
    this.loadStartedAt.set(workflow.name, Date.now());
    this.loading.add(workflow.name);
    void this.temporal
      .start(workflow, {})
      .then((handle) => this.temporal.result(workflow, handle.workflowId))
      .then(async ({ rows }) => {
        if (await stillMissing()) {
          this.logger.warn(
            { workflow: workflow.name, rows },
            'a weather table load ended, yet the table is not loaded',
          );
        }
      })
      .catch((error: unknown) => {
        this.logger.warn(
          { err: error, workflow: workflow.name },
          'a weather table load did not start, or failed',
        );
      })
      .finally(() => this.loading.delete(workflow.name));
  }

  /**
   * Whether outside sources are being asked for the place: by this call, or one before it. A source
   * is asked when it holds nothing for the place or what it held is a year old, unless it failed a
   * short while ago; two wait for what the others said (`HeatWants`). Past the person's cap the asks
   * wait for their next view, which this answer asks for.
   */
  private asks(
    userId: string,
    place: Place,
    kept: readonly { source: WeatherSourceName; askedAt: Date }[],
    wants: HeatWants,
    now: Date,
  ): boolean {
    const keyOf = (source: WeatherSource) => `${place.latitude},${place.longitude},${source.name}`;
    const due = this.sources.filter((source) => {
      const row = kept.find((each) => each.source === source.name);
      const failed = this.failedAt.get(keyOf(source)) ?? 0;
      const old = row === undefined || now.getTime() - row.askedAt.getTime() > KEPT_FOR_MS;
      return isWanted(source.name, old, wants) && now.getTime() - failed > AFTER_FAILURE_MS;
    });
    if (due.length === 0) return false;
    const fresh = due.filter((source) => !this.running.has(keyOf(source)));
    if (fresh.length === 0 || !this.started.take(userId, now.getTime())) return true;
    for (const source of fresh) {
      const key = keyOf(source);
      this.running.add(key);
      // Nothing waits for it, so it must never reject: a failure is logged and remembered.
      void this.turns
        .run(async () => {
          const answer = await source.ask(place, now, wants.stations);
          await this.keeper.keep(place, source.name, answer, new Date());
        })
        .catch((error: unknown) => {
          this.failedAt.set(key, Date.now());
          this.logger.warn(
            { err: error, source: source.name },
            'a weather source was not asked or not kept',
          );
        })
        .finally(() => this.running.delete(key));
    }
    return true;
  }
}

/** What the site's air still needs of the two sources asked after the others (`T-M05-006`). */
interface HeatWants {
  /** NOAA answered, and no station near kept the air. */
  readonly farAir: boolean;
  /** The stations whose heights are read: those the air is from now, and those kept before. */
  readonly stations: readonly Coordinate[];
  /** One of them has no kept height yet. */
  readonly unmeasured: boolean;
}

function heatWantsOf(answered: Answered, heat: HeatRead, heights: KeptHeights | null): HeatWants {
  const named = stationsNamed(heat);
  const fresh = named.filter(
    (station) => heights === null || stationHeightOf(heights, station) === undefined,
  );
  return {
    farAir: heat.near === null && answered.has('noaa'),
    stations: named.length === 0 ? [] : [...(heights?.stations ?? []), ...fresh],
    unmeasured: fresh.length > 0,
  };
}

/** Whether a source is asked now; `old`: it holds nothing for the place, or a year-old answer. */
function isWanted(source: WeatherSourceName, old: boolean, wants: HeatWants): boolean {
  if (source === 'noaa_far') return wants.farAir && old;
  if (source === 'copernicus') return wants.stations.length > 0 && (old || wants.unmeasured);
  return old;
}

const CYCLONES_SOURCE = 'IBTrACS';
const SEA_SOURCE = 'OpenStreetMap';

/** A fact of one of our own tables while the table is not loaded: who would hold it, as of today. */
function notLoaded(key: 'cyclones' | 'sea_km', today: string): WeatherFact {
  const source = key === 'cyclones' ? CYCLONES_SOURCE : SEA_SOURCE;
  return { key, value: null, source, at: today, oneSource: false };
}
