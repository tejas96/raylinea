import { Module } from '@nestjs/common';
import { NotificationController } from './notification.controller';
import { NotificationHorizonAdminRepository } from './notification.horizon.admin.repository';
import { NotificationHorizonService } from './notification.horizon.service';
import { NotificationJobsActivityRegistration } from './notification.jobs.activities';
import { NotificationRepository } from './notification.repository';
import { NotificationService } from './notification.service';

/** A person's own notices: the inbox, the bell's count, and the daily purge of what is past the horizon. */
@Module({
  controllers: [NotificationController],
  providers: [
    NotificationService,
    NotificationRepository,
    NotificationHorizonService,
    NotificationHorizonAdminRepository,
    NotificationJobsActivityRegistration,
  ],
})
export class NotificationModule {}
