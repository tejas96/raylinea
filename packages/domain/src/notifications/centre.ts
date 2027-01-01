import { MS_PER_DAY } from '../format/zone';

/**
 * How many days back the notification centre reads. It bounds every centre READ: the list, its count
 * and the badge, so the three always agree, and a daily purge deletes what is past it.
 */
export const NOTIFICATION_CENTRE_HORIZON_DAYS = 30;

/** The oldest instant the centre still reads, for a reader asking at `now`. */
export function centreHorizonStart(now: number): number {
  return now - NOTIFICATION_CENTRE_HORIZON_DAYS * MS_PER_DAY;
}
