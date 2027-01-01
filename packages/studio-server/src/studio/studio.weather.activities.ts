import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type SiteWeatherLoadActivities,
  STORMS_REFRESHED_SCHEDULE_ID,
  stormsRefreshedWorkflow,
} from '@raylinea/contracts/workflows';
import {
  stepCannotSucceed,
  TemporalActivityHost,
} from '@raylinea/server/temporal/temporal.activity-host';
import { coastRows } from './internal/coast-load';
import { stormRows } from './internal/storm-rows';
import { StudioWeatherAdminRepository } from './studio.weather.admin.repository';
import { StudioWeatherReferenceRepository } from './studio.weather.reference.repository';

/** IBTrACS rewrites its last three years each week, so a new cyclone shows within one. */
const STORMS_REFRESHED_EVERY = '7 days';

/**
 * The weather tables' loads, the api's steps: registered with the step host, they run
 * here beside the tables. The worker's `stormsLoaded` and `coastlineLoaded` workflows call them when
 * the weather view finds a table not loaded, and `stormsRefreshed` every week through its schedule,
 * on the studio's own queue. The refresh fails for good while the history since 1980 is not loaded:
 * three years alone would read as the whole record, and the view would start no full load.
 */
@Injectable()
export class StudioWeatherActivityRegistration implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TemporalActivityHost) private readonly host: TemporalActivityHost,
    @Inject(StudioWeatherAdminRepository) private readonly keeper: StudioWeatherAdminRepository,
    @Inject(StudioWeatherReferenceRepository)
    private readonly tables: StudioWeatherReferenceRepository,
  ) {}

  onModuleInit(): void {
    const activities: SiteWeatherLoadActivities = {
      loadStorms: async ({ file }) => {
        if (file === 'last3years' && !(await this.tables.hasStormHistory(new Date()))) {
          throw stepCannotSucceed(
            'the storm history since 1980 is not loaded yet: the weekly refresh waits for it',
          );
        }
        return { rows: await this.keeper.keepStorms(stormRows(file)) };
      },
      loadCoastline: async () => ({ rows: await this.keeper.replaceCoast(coastRows()) }),
    };
    this.host.register({
      taskQueue: stormsRefreshedWorkflow.taskQueue,
      activities,
      schedule: {
        id: STORMS_REFRESHED_SCHEDULE_ID,
        workflow: stormsRefreshedWorkflow,
        input: {},
        every: STORMS_REFRESHED_EVERY,
      },
    });
  }
}
