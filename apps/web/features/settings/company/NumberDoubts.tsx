'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { MarketRules } from '@raylinea/data/react';
import { type NumberDoubt, TELLS_REGION } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Banner, Button } from '@raylinea/ui';
import { useRegions } from '../../shared';
import type { CompanyForm } from './use-company-form';

interface NumberDoubtsProps {
  readonly value: CompanyForm;
  readonly set: (part: Partial<CompanyForm>) => void;
  readonly rules: MarketRules;
  readonly mayChangeAddress: boolean;
  /** The number that is asked about: each question stands under its own. */
  readonly of: string;
}

type Differs = Extract<NumberDoubt, { kind: 'differs' }>;

/**
 * Two numbers that do not fit together, or one that looks wrong: named, and nothing is saved until the
 * person says which one is right. The state alone decides which tax stands on each invoice.
 */
export function NumberDoubts({ value, set, rules, mayChangeAddress, of }: NumberDoubtsProps) {
  const t = useT();
  const { nameOf: regionOf } = useRegions();
  const { tax, identity } = rules.pack;
  const nameOf = (type: string) =>
    [...tax.registrationTypes, ...identity.companyNumbers].find((each) => each.type === type)?.name
      .en ?? type;
  const doubts = rules.numberDoubts(
    {
      numbers: { ...value.taxRegistrations, ...value.companyNumbers },
      region: value.address.region ?? null,
    },
    value.answeredDoubts,
  );
  const wordsOf = ({ what, told, given }: Differs) =>
    what === TELLS_REGION
      ? { what, told: regionOf(told), given: regionOf(given) }
      : { what: nameOf(what), told, given };
  const sentenceOf = (doubt: NumberDoubt): TranslatedText => {
    const number = nameOf(doubt.type);
    if (doubt.kind !== 'differs') return t(`settings.doubt.${doubt.kind}`, { number });
    const { what, told, given } = wordsOf(doubt);
    return doubt.what === TELLS_REGION
      ? t('settings.doubt.region', { number, told, given })
      : t('settings.doubt.number', { number, what, told, given });
  };
  const take = ({ what, told }: Differs) =>
    set(
      what === TELLS_REGION
        ? { address: { ...value.address, region: told } }
        : { companyNumbers: { ...value.companyNumbers, [what]: told } },
    );
  return doubts
    .filter(({ type }) => type === of)
    .map((doubt) => (
      <Banner
        key={doubt.key}
        tone="warning"
        title={sentenceOf(doubt)}
        act={
          <>
            {doubt.kind === 'differs' && (mayChangeAddress || doubt.what !== TELLS_REGION) ? (
              <Button size="sm" variant="secondary" onClick={() => take(doubt)}>
                {t('settings.doubt.take', { told: wordsOf(doubt).told })}
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => set({ answeredDoubts: [...value.answeredDoubts, doubt.key] })}
            >
              {doubt.kind === 'differs' ? t('settings.doubt.both') : t('settings.doubt.isRight')}
            </Button>
          </>
        }
      />
    ));
}
