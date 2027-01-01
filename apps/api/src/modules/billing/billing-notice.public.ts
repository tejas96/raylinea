/**
 * The billing notices' export surface (apps/api/CLAUDE.md §Local conventions): the module alone,
 * which `AppModule` imports. Apart from `billing.public.ts` on purpose: the notices reach the
 * settings and the notification modules, and who asks billing for a limit needs neither.
 */
export { BillingNoticeModule } from './billing-notice.module';
