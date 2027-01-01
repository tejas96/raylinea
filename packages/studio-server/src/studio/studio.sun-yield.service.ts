import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { EnergyPlane, SunYieldWire } from '@raylinea/contracts';
import type { Coordinate } from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import { PinoLogger } from 'nestjs-pino';
import {
  type FilledYield,
  type KeptPlane,
  ProposalsEnergyService,
} from '../proposals/proposals.public';
import { SettingsService } from '../settings/settings.public';
import { AtMost } from './internal/at-most';
import { toHundredth } from './internal/hundredth';
import { PerMinuteCap } from './internal/per-minute-cap';
import { planePlaceOf, planesRead } from './internal/sun-planes';
import { StudioRepository } from './studio.repository';

/** The asks of the energy source one api process has out at a time: it allows 30 a second. */
const ASKS_AT_ONCE = 5;
/**
 * A place's run ends at this many asks in a row with no answer: twice what is out at a time, so a
 * lost connection that takes every ask out with it does not end it.
 */
const SILENT_MAX = 2 * ASKS_AT_ONCE;
/** A plane that got no answer is asked again at once, up to this many times in all. */
const ASKS_A_PLANE = 3;
/** The places one person may have asked for in a minute. */
const RUNS_PER_MINUTE = 12;

const keyOf = ({ latitude, longitude }: Coordinate) => `${latitude},${longitude}`;

const wireMonths = (perKwp: readonly number[] | null) => perKwp?.map(toHundredth) ?? null;

/**
 * What 1 kWp makes in a year at a design's site, and how that changes with the tilt and the direction
 * of the panels. It answers the year twice: before every loss, from the best plane at the pin, else for the
 * deal's district (a design takes its own losses off that one); and after the proposal's flat losses, for a
 * studio of before. The planes are asked once for each place, shared by every company there, and the answer never waits for
 * them: the asks go on after it, and the studio asks again for what they brought. A run lost with its
 * process costs a later ask and nothing else, so it is no durable job.
 */
@Injectable()
export class StudioSunYieldService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(ProposalsEnergyService) private readonly energy: ProposalsEnergyService,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(StudioSunYieldService.name);
  }

  /** The places being asked for now. */
  private readonly running = new Set<string>();
  /** The places the source holds nothing for, so they are not asked for again and again. */
  private readonly nowhere = new Set<string>();
  /** The places whose best plane was asked once more, for what the source says of its year. */
  private readonly askedAgain = new Set<string>();
  private readonly turns = new AtMost(ASKS_AT_ONCE);
  private readonly started = new PerMinuteCap(RUNS_PER_MINUTE);

  async sunYield(reader: Reader, designId: string): Promise<SunYieldWire> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw new NotFoundException('No such design.');
    const { pin, area } = facts.site;
    const place = pin === null ? null : planePlaceOf(pin);
    const read = planesRead(place === null ? [] : await this.energy.keptPlanes(place));
    const asking = place !== null && this.asks(reader.actorId, place, read.missing);
    const { best } = read;
    if (place !== null && !asking && best?.parts === null) this.asksAgain(reader.actorId, place);
    const filled =
      area === null
        ? null
        : await this.energy.yieldFor(await this.settings.packOf(reader.tenantId), area);
    return {
      ...this.yearOf(filled, best),
      best:
        best === null || read.planes === null
          ? null
          : { tiltDeg: best.tiltDeg, facingDeg: best.facingDeg, kwhPerKwp: best.kwhPerKwp },
      planes: read.planes,
      asking,
    };
  }

  /**
   * The year of 1 kWp. After the proposal's losses it is the proposal's own fill for the deal's district,
   * else the best plane's at the pin. Before them, and by month, it is the plane's own first: that one is
   * read with no far hills, which the studio counts in its shade.
   */
  private yearOf(
    filled: FilledYield | null,
    best: KeptPlane | null,
  ): Pick<SunYieldWire, 'kwhPerKwp' | 'basis' | 'bare' | 'months'> {
    const plane: SunYieldWire['bare'] =
      best === null ? null : { kwhPerKwp: best.kwhPerKwp, basis: 'source', parts: best.parts };
    const perKwp = filled?.yieldPerKwp ?? null;
    if (filled === null || perKwp === null) {
      return {
        kwhPerKwp: best && toHundredth(this.energy.yearAfterLosses([best.kwhPerKwp])),
        basis: best && 'source',
        bare: plane,
        months: wireMonths(best?.monthsPerKwp ?? null),
      };
    }
    const basis = filled.source?.kind === 'record' ? 'source' : 'built_in';
    const year = toHundredth(perKwp.reduce((sum, month) => sum + month, 0));
    return {
      kwhPerKwp: toHundredth(this.energy.yearAfterLosses(perKwp)),
      basis,
      bare: plane ?? { kwhPerKwp: year, basis, parts: null },
      months: wireMonths(best?.monthsPerKwp ?? perKwp),
    };
  }

  /**
   * A place kept before the source's own parts were: its best plane is asked once more, and nobody waits
   * for it. No answer: the next reader asks. An answer with no parts in it is not asked for again.
   */
  private asksAgain(userId: string, place: Coordinate): void {
    const key = keyOf(place);
    if (this.askedAgain.has(key) || !this.started.take(userId, Date.now())) return;
    this.askedAgain.add(key);
    void this.turns
      .run(() => this.energy.planeFor(place, 'best'), false)
      .catch((error: unknown) => {
        this.askedAgain.delete(key);
        this.logger.warn({ err: error }, 'a kept plane was not asked again');
      });
  }

  /** Whether the missing planes are being asked: by this call, or by one before it for the place. */
  private asks(userId: string, place: Coordinate, missing: readonly EnergyPlane[]): boolean {
    const key = keyOf(place);
    if (missing.length === 0 || this.nowhere.has(key)) return false;
    if (this.running.has(key)) return true;
    if (!this.started.take(userId, Date.now())) return false;
    this.running.add(key);
    // Nothing waits for it, so it must never reject: `askAll` logs what went wrong.
    void this.askAll(key, place, missing).finally(() => this.running.delete(key));
    return true;
  }

  /**
   * Every plane of a place asked. Its best one goes ahead of every other place's, because a design's year
   * starts from it; so does one that got no answer, or a single lost connection would
   * hold the place's planes back until every other place is done. The run is over when the source is
   * down, or holds nothing for the place.
   */
  private async askAll(key: string, place: Coordinate, planes: readonly EnergyPlane[]) {
    let silent = 0;
    const once = async (plane: EnergyPlane): Promise<'done' | 'no-answer'> => {
      if (silent >= SILENT_MAX || this.nowhere.has(key)) return 'done';
      try {
        if (!(await this.energy.planeFor(place, plane))) this.nowhere.add(key);
        silent = 0;
        return 'done';
      } catch (error) {
        silent += 1;
        this.logger.warn({ err: error }, 'a plane was not asked or not kept');
        return 'no-answer';
      }
    };
    const ask = async (plane: EnergyPlane) => {
      for (let asked = 0; asked < ASKS_A_PLANE; asked += 1) {
        const goesAhead = plane === 'best' || asked > 0;
        if ((await this.turns.run(() => once(plane), goesAhead)) === 'done') return;
      }
    };
    await Promise.all(planes.map(ask));
  }
}
