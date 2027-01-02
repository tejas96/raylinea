'use client';
import type { MarketRules } from '@raylinea/data/react';
import { COMPANY_NAME_MAX } from '@raylinea/domain';
import { Input, PhoneField, Text, TextAct } from '@raylinea/ui';
import { AddressFields, useRegions } from '../../shared';
import { FormSection } from './FormSection';
import type { CompanyForm, CompanyFormState } from './use-company-form';
import { useReader, useT } from './words';
import { placeOfZone } from './zone-place';

interface PartProps {
  readonly value: CompanyForm;
  readonly set: (part: Partial<CompanyForm>) => void;
}

interface CheckedProps extends PartProps {
  readonly wrong: CompanyFormState['wrong'];
}

export function CompanyNames({ value, set, wrong }: CheckedProps) {
  const t = useT();
  return (
    <FormSection name={t('settings.name')}>
      <Input
        label={t('field.brandName')}
        autoComplete="organization"
        maxLength={COMPANY_NAME_MAX}
        value={value.brandName}
        onChange={(brandName) => set({ brandName })}
        error={wrong.includes('brandName') ? t('settings.nameMissing') : undefined}
      />
      <Input
        label={t('field.legalName')}
        maxLength={COMPANY_NAME_MAX}
        value={value.legalName}
        onChange={(legalName) => set({ legalName })}
        helper={t('settings.legalNameWhat')}
      />
    </FormSection>
  );
}

interface CompanyAddressProps extends PartProps {
  readonly rules: MarketRules;
  readonly isResting: boolean;
}

export function CompanyAddress({ value, set, rules, isResting }: CompanyAddressProps) {
  const t = useT();
  return (
    <FormSection name={t('field.address')}>
      <AddressFields
        value={value.address}
        onChange={(address) => set({ address })}
        rules={rules}
        isResting={isResting}
        sayLoose={(name) => t('settings.mayBeEmpty', { name })}
      />
      {isResting ? <StillMissing address={value.address} rules={rules} /> : null}
      <ZoneOffer value={value} set={set} rules={rules} />
    </FormSection>
  );
}

/** An address that was begun and is not whole: it is saved, and the page says what a paper still needs. */
function StillMissing({
  address,
  rules,
}: {
  readonly address: CompanyForm['address'];
  readonly rules: MarketRules;
}) {
  const { t, language, marketWords } = useReader();
  const missing = rules.missingAddressParts(address);
  const isBegun = Object.values(address).some((part) => part.trim() !== '');
  if (!isBegun || missing.length === 0) return null;
  const { market } = rules.pack;
  const names = missing.map(({ name, label }) =>
    marketWords(label, `market.${market}.address.${name}`),
  );
  return (
    <span className="text-sm text-warning">
      {t('settings.addressNeeds', {
        names: new Intl.ListFormat(language, { type: 'conjunction' }).format(names),
      })}
    </span>
  );
}

/** A state on another clock than the company's: the days and the reminders would be hours off. */
function ZoneOffer({ value, set, rules }: PartProps & { readonly rules: MarketRules }) {
  const t = useT();
  const { nameOf } = useRegions();
  const region = rules.pack.address.regions.find(({ code }) => code === value.address.region);
  const zone = region?.timeZone ?? null;
  if (region === undefined || zone === null || zone === value.timeZone) return null;
  const place = placeOfZone(zone);
  return (
    <Text color="secondary">
      {t('settings.zoneDiffers', {
        region: nameOf(region.code),
        zone: placeOfZone(value.timeZone),
      })}{' '}
      <TextAct onPress={() => set({ timeZone: zone })}>{t('settings.zoneTake', { place })}</TextAct>
    </Text>
  );
}

export function CompanyContact({ value, set, wrong }: CheckedProps) {
  const t = useT();
  return (
    <FormSection name={t('settings.contact')}>
      <PhoneField
        label={t('field.phoneE164')}
        value={value.phoneE164 ?? undefined}
        onChange={(phone) => set({ phoneE164: phone === '' ? null : phone })}
        error={wrong.includes('phoneE164') ? t('me.phoneUnread') : undefined}
      />
      <Input
        label={t('field.email')}
        type="email"
        value={value.email}
        onChange={(email) => set({ email })}
        error={wrong.includes('email') ? t('me.emailUnread') : undefined}
      />
      <Input
        label={t('field.website')}
        type="url"
        value={value.website}
        onChange={(website) => set({ website })}
        error={wrong.includes('website') ? t('settings.websiteUnread') : undefined}
      />
    </FormSection>
  );
}
