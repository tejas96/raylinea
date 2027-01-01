import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import {
  NOTIFICATION_HORIZON_PURGE_SCHEDULE_ID,
  type NotificationHorizonPurgeActivities,
  notificationHorizonPurgeWorkflow,
} from '@raylinea/contracts/workflows';
import { TemporalActivityHost } from '../../common/temporal/temporal.activity-host';
import { NotificationHorizonService } from './notification.horizon.service';

/** The purge runs daily: a row a day past the horizon is unread by every centre read anyway. */
const PURGE_EVERY = '1 day';

/**
 * The purge's step, registered with the step host: it runs here, beside the notification table. The
 * worker's `notificationHorizonPurge` workflow calls it through its schedule.
 */
@Injectable()
export class NotificationJobsActivityRegistration implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(TemporalActivityHost) private readonly host: TemporalActivityHost,
    @Inject(NotificationHorizonService) private readonly horizon: NotificationHorizonService,
  ) {}

  onModuleInit(): void {
    const purge: NotificationHorizonPurgeActivities = {
      purgeNotificationsPastHorizon: () => this.horizon.purgePastHorizon(Date.now()),
    };
    this.host.register({
      taskQueue: notificationHorizonPurgeWorkflow.taskQueue,
      activities: purge,
      schedule: {
        id: NOTIFICATION_HORIZON_PURGE_SCHEDULE_ID,
        workflow: notificationHorizonPurgeWorkflow,
        input: {},
        every: PURGE_EVERY,
      },
    });
  }
}
