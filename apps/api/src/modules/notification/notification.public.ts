/**
 * The notification module's export surface (apps/api/CLAUDE.md §Local conventions): the module,
 * and the ONE writer every other repository calls with its own transaction — so the record and the
 * change that earned it commit together and no module ever keeps a second inbox — with the
 * `activeOwnersOf` lookup and the per-language words its callers share.
 */
export { NotificationModule } from './notification.module';
export { type NoticeWords, renderedInEveryLanguage } from './notification.words';
export { activeOwnersOf, recordNotificationsTo } from './notification.writes.repository';
