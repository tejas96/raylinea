import { companyProfile, tenant } from '@raylinea/db';
import { type CompanyMarket, DATE_FORMS } from '@raylinea/domain';

type Chosen = Pick<typeof tenant.$inferSelect, 'marketCode' | 'currencyCode' | 'countryCode'> &
  Pick<typeof companyProfile.$inferSelect, 'taxName' | 'taxRate' | 'dateForm'>;

/** What `marketOf` reads, for a select over `tenant` and `companyProfile`. */
export const marketColumns = {
  marketCode: tenant.marketCode,
  currencyCode: tenant.currencyCode,
  countryCode: tenant.countryCode,
  taxName: companyProfile.taxName,
  taxRate: companyProfile.taxRate,
  dateForm: companyProfile.dateForm,
};

/** How the pack of a company is found (`MarketPackService.packFor`): its market, and what it chose itself. */
export function marketOf({ marketCode, countryCode, dateForm, ...chosen }: Chosen): CompanyMarket {
  if (countryCode === null) return { marketCode, own: null };
  const { currencyCode, taxName, taxRate } = chosen;
  const own = { countryCode, currencyCode, taxName, taxRate, dateForm: dateForm ?? DATE_FORMS[0] };
  return { marketCode, own };
}
