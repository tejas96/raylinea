import { Inject, Injectable } from '@nestjs/common';
import {
  ENERGY_SOURCE_OF_RECORD,
  type EnergyPlane,
  type EnergySourceOfRecord,
  type PlaneAnswer,
} from '@raylinea/contracts';
import {
  type AreaRef,
  type Coordinate,
  isMonthlyFigures,
  locateArea,
  type MarketPack,
  type PerformanceFields,
} from '@raylinea/domain';
import {
  builtInMonthlyYield,
  builtInYieldTableOf,
  newDraftYearlyKwhPerKwp,
} from '@raylinea/domain/server';
import { PinoLogger } from 'nestjs-pino';
import { EnergyEstimateAdminRepository } from './proposals.energy.admin.repository';
import { EnergyEstimateReferenceRepository } from './proposals.energy.reference.repository';
import { PlaneYieldAdminRepository } from './proposals.plane-yield.admin.repository';
import {
  type KeptPlane,
  PlaneYieldReferenceRepository,
} from './proposals.plane-yield.reference.repository';

/** What a fill gives step 4: the yield for 1 kWp, where it came from and how exact its point was. */
export type FilledYield = Pick<PerformanceFields, 'yieldPerKwp' | 'source' | 'grain'>;

/**
 * Step 4's fill: the source of record for the site's
 * point — asked once per point, at 1 kWp, then kept — and, when it does not answer in time, the
 * built-in estimate with its own label, so the step always completes. The studio reads the same
 * source: what one plane makes before losses, and, for a studio of before, the year a new proposal would show.
 */
@Injectable()
export class ProposalsEnergyService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(ENERGY_SOURCE_OF_RECORD) private readonly source: EnergySourceOfRecord,
    @Inject(EnergyEstimateReferenceRepository)
    private readonly kept: EnergyEstimateReferenceRepository,
    @Inject(EnergyEstimateAdminRepository) private readonly keeper: EnergyEstimateAdminRepository,
    @Inject(PlaneYieldReferenceRepository)
    private readonly planes: PlaneYieldReferenceRepository,
    @Inject(PlaneYieldAdminRepository) private readonly planeKeeper: PlaneYieldAdminRepository,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  /** The yield for a site, or `null` where the market holds neither the place nor an estimate for it. */
  async yieldFor(pack: MarketPack, site: AreaRef): Promise<FilledYield | null> {
    const located = locateArea(pack.formats.areas, site);
    if (located === null) return null;
    const recorded = await this.recordedAt(located.coordinate);
    if (recorded !== null) {
      return {
        yieldPerKwp: recorded.yieldPerKwp,
        source: { kind: 'record', databases: [recorded.database] },
        grain: located.grain,
      };
    }
    const table = builtInYieldTableOf(pack.market);
    const builtIn = table === null ? null : builtInMonthlyYield(table, site);
    return builtIn === null
      ? null
      : { yieldPerKwp: builtIn.yieldPerKwp, source: { kind: 'estimate' }, grain: builtIn.grain };
  }

  /** What 1 kWp makes in a year after a new proposal's losses, from a yield at zero loss. Only a studio of before counts with it. */
  yearAfterLosses(perKwp: readonly number[]): number {
    return newDraftYearlyKwhPerKwp(perKwp);
  }

  /** The planes of a point the source answered before, newest first. */
  keptPlanes(point: Coordinate): Promise<readonly KeptPlane[]> {
    return this.planes.at(point);
  }

  /**
   * One plane of a point asked of the source now, and kept; `false` where the source holds nothing for
   * the point. Rejects when it does not answer.
   */
  async planeFor(point: Coordinate, plane: EnergyPlane): Promise<boolean> {
    const answer = await this.source.planeYield(point, plane);
    if (answer === null) return false;
    if (plane === 'best') this.warnOfGaps(answer);
    await this.planeKeeper.keep(point, { ...answer, best: plane === 'best' }, new Date());
    return true;
  }

  /** A best plane kept without them shows a shorter list in the studio, for good: the log says why. */
  private warnOfGaps({ monthsPerKwp, parts }: PlaneAnswer): void {
    const missing = [
      ...(monthsPerKwp === null ? ['months'] : []),
      ...(parts === null ? ['sun or angle'] : []),
      ...(parts !== null && parts.spreadKwh === null ? ['spread'] : []),
      ...(parts !== null && parts.years === null ? ['years'] : []),
    ];
    if (missing.length > 0) this.logger.warn({ missing }, 'the energy source left parts out');
  }

  /** What the source of record says of a point: its kept answer, else a fresh one, else nothing. */
  private async recordedAt(point: { latitude: number; longitude: number }) {
    const kept = await this.kept.at(point);
    if (kept !== null) return kept;
    try {
      const answer = await this.source.monthlyYield(point);
      if (!isMonthlyFigures(answer.yieldPerKwp)) return null;
      await this.keeper.keep(point, answer, new Date());
      return answer;
    } catch (error) {
      // The source is down, slow, or has no data for the point: the built-in estimate fills it.
      this.logger.warn({ err: error }, 'energy source did not answer');
      return null;
    }
  }
}
