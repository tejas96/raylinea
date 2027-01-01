/**
 * A person's own notices: what the product can tell them, and how far back the centre reads. The
 * record they are written into is `packages/db`'s; the words they carry are `packages/i18n`'s.
 */
export { centreHorizonStart, NOTIFICATION_CENTRE_HORIZON_DAYS } from './centre';
export { NOTIFICATION_READ_FILTERS, NOTIFICATION_TYPES, type NotificationType } from './types';
