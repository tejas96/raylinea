/**
 * The CRM's copy, re-exported once so the package root names one line for the whole
 * area: the vocabulary and marks every lead surface shares, each screen's words, and the notices
 * and messages the api writes. Each module below is the copy; this file holds none of its own.
 */
export * from './assign-picker';
export * from './crm-vocabulary';
export * from './customer-merge';
export * from './customer-merge-pair';
export {
  type CrmMessageKey,
  crmMessageTemplate,
  installDurationWords,
  type ProposalMessageKey,
  proposalMessageTemplate,
  proposalMoneyLineWords,
} from './customer-messages';
export * from './dedupe-sheet';
export * from './lead-act-failure';
export * from './lead-designs';
export * from './lead-detail';
export * from './lead-detail-parts';
export * from './lead-detail-sheets';
export * from './lead-import';
export * from './lead-inbox';
export * from './lead-inbox-acts';
export * from './lead-marks';
export { leadAssignedNotice, leadEnquiryNotice, leadUnassignedNotice } from './lead-notices';
export * from './lead-site';
export * from './lead-timeline';
export * from './lead-timeline-stream';
export * from './leads-list';
export * from './quick-add';
export * from './search';
export * from './site-details';
export * from './studio-canvas';
export * from './studio-height';
export * from './studio-length';
export * from './studio-roof';
export * from './team-reassign';
