'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import type { MarketRules } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Letterhead, Text, useFormat } from '@raylinea/ui';
import { usePicture } from '../../shell';

/** Without its beginning, as people write it on paper. */
const shortSite = (website: string) => website.replace(/^https?:\/\//i, '').replace(/\/$/, '');

/** The head of the company's papers, with all that is typed now. */
export function CompanyPaper({ company, rules }: { company: CompanyProfile; rules: MarketRules }) {
  const t = useT();
  const format = useFormat();
  const logo = usePicture(company.logoFileId);
  const { brandName, legalName, colour, address, phoneE164, email, website, about } = company;
  const numbers = rules.pack.tax.registrationTypes.flatMap(({ type, name }) => {
    const value = company.taxRegistrations[type]?.trim() ?? '';
    return value === '' ? [] : [{ name: name.en, value }];
  });
  const contacts = [
    phoneE164 === null ? '' : format.phone(phoneE164),
    email ?? '',
    shortSite(website ?? ''),
  ];
  return (
    <section aria-label={t('settings.paper')} className="flex flex-col gap-(--sp-3)">
      <Letterhead
        name={legalName?.trim() || brandName}
        logo={logo}
        colour={colour ?? undefined}
        address={rules.addressLines(address)}
        numbers={numbers}
        contacts={contacts.filter((line) => line !== '')}
        about={about?.trim() || undefined}
      />
      <Text color="secondary">{t('settings.paperWhat')}</Text>
    </section>
  );
}
