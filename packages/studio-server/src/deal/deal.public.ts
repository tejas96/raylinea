/**
 * The deal module's export surface (apps/api/CLAUDE.md §Local conventions): the door the studio side
 * reads and tells a deal through (`dealHost`, the rows a query joins), and where the product that
 * keeps the deals puts itself (`attachDealHost`).
 */
export {
  attachDealHost,
  type CustomerNews,
  type DealEdit,
  type DealHost,
  type DealRef,
  dealHost,
  type HeldDeal,
  type LinkVia,
  type NoticeFacts,
  type PersonsAct,
  type ReadyNotice,
  type ToSend,
  type WonDeal,
} from './deal.host';
export { DealModule } from './deal.module';
export {
  contactsOfCustomer,
  dealContactRows,
  dealInReach,
  dealOfCompany,
  dealOfReader,
  dealRows,
  memberWhoMay,
} from './deal.reads.repository';
export { type DealTables, deal, dealContact, itsDeal } from './deal.rows.repository';
