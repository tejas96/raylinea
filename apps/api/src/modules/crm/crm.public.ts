/**
 * The CRM module's export surface (apps/api/CLAUDE.md §Local conventions): the module, and the
 * pieces every later CRM slice and the search module build on — so the scope predicate, the
 * timeline writer, the lead read and the number match each exist once.
 *
 * Each writer and reader takes the CALLER's transaction, so what it writes commits with the change
 * that caused it, and names its tenant in every query.
 */
export { leadAssignersOf, leadHoldersOf, openLeadCountsOf } from './crm.assign-load.repository';
export { customerRecordOf } from './crm.customer-record.repository';
export {
  currentLeadOf,
  customerIdsOf,
  customerInScope,
  lockPhone,
  type PhoneMatch,
  phoneMatchOf,
} from './crm.customers.repository';
export { leadCustomerJoin, leadOwner, leadSummaryColumns } from './crm.lead-columns.repository';
export {
  findLeadInScope,
  loadLeadDetail,
  type ScopedLead,
} from './crm.lead-detail.repository';
export { leadFilesOf } from './crm.lead-files.repository';
export {
  lockLeadInScope,
  personOf,
} from './crm.lead-lock.repository';
export { CrmModule } from './crm.module';
export {
  closeTasksRaisedBy,
  type TaskToRaise,
} from './crm.raised-tasks.repository';
export {
  activeLead,
  awaitingTriage,
  leadScopeWhere,
} from './crm.scope.repository';
export {
  type ActivityActorRef,
  type ActivityBody,
  type ActivityEntry,
  type MovedLead,
  type RecordedActivity,
  recordActivity,
  recordLeadMoves,
} from './crm.timeline.repository';
export {
  type LeadLifecycleRow,
  lifecycleColumnsOf,
} from './internal/lead-lifecycle';
export { leadSummaryOf } from './internal/lead-wire';
export { phoneLockKey } from './internal/phone-lock';
