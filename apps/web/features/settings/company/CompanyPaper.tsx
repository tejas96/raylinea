'use client';
import type { CompanyProfile, CompanyRegistration } from '@raylinea/contracts';
import type { MarketRules } from '@raylinea/data/react';
import type { PaperLine } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { Letterhead, Text, useFormat } from '@raylinea/ui';
import { usePicture } from '../../shell';

interface CompanyPaperProps {
  readonly company: CompanyProfile;
  readonly registrations: readonly CompanyRegistration[];
  readonly rules: MarketRules;
}

/** Without its beginning, as people write it on paper. */
const shortSite = (website: string) => website.replace(/^https?:\/\//i, '').replace(/\/$/, '');

/** The head and the foot of the company's papers, with all that is typed now. */
export function CompanyPaper({ company, registrations, rules }: CompanyPaperProps) {
  const { t, marketWords } = useReader();
  const format = useFormat();
  const logo = usePicture(company.logoFileId);
  const { brandName, legalName, colour, address, phoneE164, email, website, about } = company;
  const { head, foot, invoice } = rules.paperOf({ ...company, registrations });
  const numbersOf = (lines: readonly PaperLine[]) =>
    lines.map(({ type, label, isWord, region, value }) => {
      const name = isWord ? marketWords(label, `market.${type}.name`) : label.en;
      return { name: region === null ? name : `${name} ${region}`, value };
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
        contacts={contacts.filter((line) => line !== '')}
        numbers={numbersOf(head)}
        foot={numbersOf(foot)}
        about={about?.trim() || undefined}
      />
      <Text color="secondary">
        {t('settings.paperWhat')}
        {invoice.length === 0
          ? null
          : ` ${t('settings.paperInvoice', {
              numbers: numbersOf(invoice)
                .map(({ name }) => name)
                .join(', '),
            })}`}
      </Text>
    </section>
  );
}
