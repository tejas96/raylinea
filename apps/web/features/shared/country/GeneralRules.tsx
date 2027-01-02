'use client';
import { useT } from '@raylinea/i18n/react';
import { Text } from '@raylinea/ui';
import { useWorldNames } from './use-country-name';

/** What a company in a country without a list of ours has to know: what it says itself, and what nobody checked. */
export function GeneralRules({ countryCode }: { countryCode: string }) {
  const t = useT();
  const names = useWorldNames();
  return (
    <Text color="secondary">{t('country.general', { country: names.country(countryCode) })}</Text>
  );
}
