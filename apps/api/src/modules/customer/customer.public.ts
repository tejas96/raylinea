/**
 * Customers, houses and leads. A later part takes a sale on with `offerSent` and `moveLead`, hangs its own
 * facts into the line and the next step through `DealSources`, and shows on the timeline by its events.
 */
export { CustomerModule } from './customer.module';
export { LeadCompanies, type LeadCompany } from './lead.company';
export { setFollowUpBy } from './lead.dates';
export { moveLead } from './lead.moves';
