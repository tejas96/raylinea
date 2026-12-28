'use client';
import { useBlockedSave } from '@raylinea/data/react';
import { billingDenialOf, billingDenialWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { BillingDenial } from '@raylinea/ui';

/**
 * The one denial: any save the billing gate refuses, on any page, opens it. Mounted once, beside
 * the pages, so no screen says the refusal itself.
 */
export function BillingDenialHost() {
  const t = useTranslate();
  const { blocked, dismiss } = useBlockedSave();
  return (
    <BillingDenial
      denial={blocked === null ? null : billingDenialOf(t, blocked)}
      words={billingDenialWords(t)}
      onClose={dismiss}
    />
  );
}
