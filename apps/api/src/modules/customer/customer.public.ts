/**
 * Customers, houses and leads. A later part takes a sale on with `moveLead` (an offer that was sent is
 * `proposalSent`, an accepted one is `won`), hangs its own facts into the line and the next step through
 * `DealSources`, and shows on the timeline by its events (`shows` in the catalogue of events).
 */
export { CustomerModule } from './customer.module';
export { LeadCompanies, type LeadCompany } from './lead.company';
export { setFollowUpBy } from './lead.dates';
export { moveLead } from './lead.moves';
