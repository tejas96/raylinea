import type { PackLabel } from '../format/languages';
import type { MarketPack } from './pack';

type Labels = Readonly<Record<string, PackLabel>>;

function named<Entry>(
  entries: readonly Entry[],
  nameOf: (entry: Entry) => string,
  labelOf: (entry: Entry) => PackLabel | null,
): Labels {
  return Object.fromEntries(
    entries.flatMap((entry) => {
      const label = labelOf(entry);
      return label === null ? [] : [[nameOf(entry), label]];
    }),
  );
}

/**
 * The pack's labels that a language translates, each by the name its translation has in a word file
 * (`packages/i18n/words`): `market.<CODE>.<area>.<name>`. A statutory name, as `GSTIN`, is never
 * translated and is not among them.
 */
export function packLabels(pack: MarketPack): Labels {
  const { market, formats, tax, address, identity, terms, channels, payments, company } = pack;
  const at = (path: string) => `market.${market}.${path}`;
  return {
    [at('name')]: formats.name,
    ...named(
      [...tax.registrationTypes, ...identity.companyNumbers, ...identity.registrations],
      ({ type }) => `market.${type}.format`,
      ({ format }) => format,
    ),
    ...named(
      [
        ...[...tax.registrationTypes, ...identity.companyNumbers].filter(({ isWord }) => isWord),
        ...identity.registrations,
      ],
      ({ type }) => `market.${type}.name`,
      ({ name }) => name,
    ),
    ...named(
      identity.registrations,
      ({ type }) => `market.${type}.issuer`,
      ({ issuer }) => issuer,
    ),
    ...named(
      identity.companyNumbers.flatMap(({ type, holders }) =>
        Object.entries(holders?.kinds ?? {}).map(([sign, label]) => ({ type, sign, label })),
      ),
      ({ type, sign }) => `market.${type}.holder.${sign}`,
      ({ label }) => label,
    ),
    ...named(
      address.hasRegionWords ? address.regions : [],
      ({ code }) => at(`region.${code}`),
      ({ name }) => ({ en: name }),
    ),
    [at('logTime')]: company.logTime.said,
    ...named(
      address.parts,
      ({ name }) => at(`address.${name}`),
      ({ label }) => label,
    ),
    ...named(
      address.parts,
      ({ name }) => at(`address.${name}.format`),
      ({ format }) => format,
    ),
    ...named(
      Object.entries(terms),
      ([name]) => at(`term.${name}`),
      ([, label]) => label,
    ),
    ...named(
      tax.rates,
      ({ id }) => at(`taxRate.${id}`),
      ({ name }) => name,
    ),
    ...named(
      identity.personalPapers,
      ({ type }) => at(`paper.${type}`),
      ({ name }) => name,
    ),
    ...named(
      channels.leadSources,
      ({ id }) => at(`leadSource.${id}`),
      ({ name }) => name,
    ),
    ...named(
      payments.ways,
      ({ id }) => at(`payWay.${id}`),
      ({ name }) => name,
    ),
    ...named(
      payments.financing,
      ({ id }) => at(`financing.${id}`),
      ({ name }) => name,
    ),
    ...named(
      payments.accountFields,
      ({ name }) => at(`account.${name}`),
      ({ label }) => label,
    ),
    ...named(
      payments.accountFields,
      ({ name }) => at(`account.${name}.format`),
      ({ format }) => format,
    ),
    ...named(
      company.keepTimes,
      ({ record }) => at(`record.${record}`),
      ({ name }) => name,
    ),
  };
}
