/**
 * The notification module's export surface (apps/api/CLAUDE.md §Local conventions): the module,
 * the ONE writer every other repository calls with its own transaction — so the record and the
 * change that earned it commit together and no module ever keeps a second inbox,
 * with the `epc_owner` lookup, the one resolver of the four recipient rules
 * (`recipientsFor`) and the per-language words its callers share — and the sender that carries its
 * push.
 *
 * The two are called at different moments on purpose. `recordNotification` runs INSIDE the
 * emitting transaction; `NotificationPushService.deliver` runs after it commits, because a push
 * sent for a row that then rolled back cannot be recalled.
 */
export { NotificationModule } from './notification.module';
export { NotificationPushService } from './notification.push.service';
export {
  type MayRead,
  type NoticeCandidate,
  type NoticeSubjectPeople,
  recipientsFor,
} from './notification.recipients.repository';
export {
  type NoticeWords,
  renderedInEveryLanguage,
  renderedInEveryLanguageWith,
} from './notification.words';
export {
  activeOwnersOf,
  type NoticeRecipient,
  type NoticeToEach,
  type NotificationToWrite,
  recordNotification,
  recordNotificationsOnceTo,
  recordNotificationsTo,
  type TenantQuietHours,
} from './notification.writes.repository';
