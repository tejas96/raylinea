import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { BuildingAnswer } from '@raylinea/contracts';
import { type SiteDataWire, studioDocumentSchema } from '@raylinea/contracts';
import {
  type AreaRef,
  type Coordinate,
  coordinateOf,
  type GroundPoint,
  groundOf,
  type Roof,
  roofMiddle,
  type SiteDataCredit,
  type SiteDataGap,
} from '@raylinea/domain';
import { roofGroupsOf, snappedRadius } from '@raylinea/domain/studio-kernel';
import { PinoLogger } from 'nestjs-pino';
import { OutboxDispatcher } from '../../common/temporal/outbox.dispatcher';
import type { LeadReader } from '../crm/crm.public';
import { ProposalsEnergyService } from '../proposals/proposals.public';
import { SettingsService } from '../settings/settings.public';
import {
  type GroupMap,
  type HeightsAnswer,
  heightsAnswerOf,
  noHeights,
} from './internal/site-data-answer';
import { keys, snapped } from './internal/site-data-kept';
import { boxHolds } from './internal/site-data-near';
import { siteTimeZoneAt } from './internal/site-time-zone';
import { StudioDocumentRepository } from './studio.document.repository';
import { StudioRepository } from './studio.repository';
import { StudioSiteDataRepository } from './studio.site-data.repository';
import { type CallFacts, StudioSiteSources } from './studio.site-sources.service';

/** A group this tight is asked at the sharpest detail: a dormer's and a tank's edges keep. */
const SHARPEST_RADIUS_M = 60;

/**
 * The building the pin stands on, as Google boxed it, on the pin's ground; none where the answer
 * at the pin is a neighbour's — the pin outside its box — or there is none.
 */
function pinBuildingOf(pin: Coordinate, answer: BuildingAnswer | null): GroundPoint[] {
  if (answer === null) return [];
  const { southWest, northEast } = answer.box;
  if (!boxHolds(answer.box, pin)) return [];
  return [
    southWest,
    { latitude: southWest.latitude, longitude: northEast.longitude },
    northEast,
    { latitude: northEast.latitude, longitude: southWest.longitude },
  ].map((corner) => groundOf(pin, corner));
}

/**
 * The site data of a design: read inside the request that opens the studio,
 * since its answer is what that request needs. Google's height map, one
 * call for each group of roofs, and its building data at the pin and each roof's middle; where it
 * has none, OpenStreetMap's outlines; the far hills and the sky's share of light from PVGIS; the
 * time zone from the point. Each
 * answer is kept for up to 30 days and shared by every company at the place. Nothing waits on a
 * source that does not answer: the answer says which did not.
 */
@Injectable()
export class StudioSiteDataService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(StudioDocumentRepository) private readonly documents: StudioDocumentRepository,
    @Inject(StudioSiteDataRepository) private readonly meters: StudioSiteDataRepository,
    @Inject(StudioSiteSources) private readonly sources: StudioSiteSources,
    @Inject(OutboxDispatcher) private readonly outbox: OutboxDispatcher,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(ProposalsEnergyService) private readonly energy: ProposalsEnergyService,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(StudioSiteDataService.name);
  }

  async siteData(reader: LeadReader, designId: string): Promise<SiteDataWire> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw new NotFoundException('No such design.');
    const pin = facts.site.pin;
    const none: SiteDataWire = {
      ...noHeights(),
      farHorizon: null,
      timeZone: null,
      credits: [],
      gaps: ['heights_not_covered'],
    };
    if (pin === null) return none;
    const row = await this.documents.documentOf(reader, designId);
    const roofs: readonly Roof[] =
      row === null || row === undefined ? [] : studioDocumentSchema.parse(row.body).roofs;
    const now = Date.now();
    const gaps = new Set<SiteDataGap>();
    const billed = { calls: 0 };
    const nearby = { calls: 0 };
    const call = { reader, now, gaps, billed, nearby };
    const [answer, farHorizon, skyShare, yieldPerKwp] = await Promise.all([
      this.heightsOf(pin, roofs, call),
      this.sources.farHorizonOf(pin, now, gaps),
      this.sources.skyShareOf(pin, now),
      this.yearYieldOf(reader.tenantId, facts.site.area),
    ]);
    if (billed.calls > 0 || nearby.calls > 0) {
      this.logger.info({ designId, asked: billed.calls, keptNearby: nearby.calls }, 'site data');
    }
    if (billed.calls > 0) await this.meter(reader.tenantId, designId, billed.calls, now);
    const credits: SiteDataCredit[] = [];
    if (answer.source === 'google_solar') credits.push('google_solar');
    if (answer.source === 'openstreetmap') credits.push('openstreetmap');
    if (farHorizon !== null || skyShare !== null) credits.push('pvgis');
    return {
      ...answer,
      farHorizon,
      // Absent where PVGIS gave none: a reader from before the field never meets a null.
      ...(skyShare === null ? {} : { skyShare }),
      ...(yieldPerKwp === null ? {} : { yieldPerKwp }),
      timeZone: siteTimeZoneAt(pin),
      credits,
      gaps: [...gaps],
    };
  }

  /**
   * The year's yield of 1 kWp at the site's area, before system losses (S2.6, R20): the proposal's
   * own step-4 fill — the source of record, kept per point, else the built-in estimate — summed;
   * `null` with no area, or where the market holds neither.
   */
  private async yearYieldOf(tenantId: string, area: AreaRef | null): Promise<number | null> {
    if (area === null) return null;
    const filled = await this.energy.yieldFor(await this.settings.packOf(tenantId), area);
    const months = filled?.yieldPerKwp ?? null;
    return months === null ? null : Math.round(months.reduce((all, kwh) => all + kwh, 0));
  }

  /** The heights part of the answer: Google's, else OpenStreetMap's, else none. */
  private async heightsOf(
    pin: Coordinate,
    roofs: readonly Roof[],
    call: CallFacts,
  ): Promise<HeightsAnswer> {
    if (!this.sources.heightsSetUp) {
      call.gaps.add('not_set_up');
      return this.sources.outlinesOf(pin, call.gaps);
    }
    const standing = roofs.filter((roof) => roof.on === undefined && roof.partOf === undefined);
    const middles = standing.map((roof) => roofMiddle(roof.corners));
    const points = new Map<string, Coordinate>();
    for (const at of [pin, ...middles.map((middle) => coordinateOf(pin, middle))]) {
      // Google answers the one building nearest a point: asked where the roof is, never snapped.
      points.set(keys.building(at), at);
    }
    const buildings = await Promise.all(
      [...points.values()].map((at) => this.sources.buildingAt(at, call)),
    );
    const sharpest = buildings.some((building) => building?.quality === 'high');
    // One call holds the property and what stands beside it: the pin's building and every roof's
    // ends, 50 m past them, so the first call is the one the design keeps (owner ruling).
    const pinBuilding = pinBuildingOf(pin, buildings[0] ?? null);
    const groups = roofGroupsOf(
      standing.map((roof) => roof.corners),
      pinBuilding,
    );
    const read = await Promise.all(
      groups.map(async (group, i): Promise<GroupMap | null> => {
        // The sharpest map is costly in bytes: asked at its group's own middle, never wider
        // than 60 m; any other is snapped, so neighbouring pins share it.
        const tight = sharpest && group.radiusM <= SHARPEST_RADIUS_M;
        const middle = coordinateOf(pin, group.middle);
        const served = await this.sources.heightMapFor(
          {
            at: tight ? middle : snapped(middle),
            radiusM: tight ? SHARPEST_RADIUS_M : snappedRadius(group.radiusM),
            sharpest: tight,
            ownMiddle: i === 0,
          },
          call,
        );
        if (served === null) return null;
        // The pin's group notes its map, where the straight-down picture is read.
        if (i === 0) await this.sources.notePinMap(pin, served.key, call.now);
        return { group: i, map: served.map };
      }),
    );
    const maps = read.filter((one): one is GroupMap => one !== null);
    const answer = heightsAnswerOf({ pin, standing, groups, maps, buildings });
    return answer ?? this.sources.outlinesOf(pin, call.gaps);
  }

  /** The billed calls as cost lines; a metering failure never fails the opening it counts. */
  private async meter(tenantId: string, designId: string, calls: number, now: number) {
    try {
      const events = await this.meters.meterCalls(tenantId, designId, calls, now);
      for (const event of events) await this.outbox.dispatchNow(event);
    } catch (error) {
      const cause = error instanceof Error ? error.name : 'unknown';
      this.logger.error({ designId, cause }, 'a height data call could not be metered');
    }
  }
}
