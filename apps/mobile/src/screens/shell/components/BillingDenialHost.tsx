import { useBillingStrip } from '@raylinea/data/react';
import { billingActFailureWords, billingDenialWords, shellBillingWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { BillingDenial, shellBillingOf, useFormat } from '@raylinea/ui';
import { useBillingStripAdapter } from '../use-billing-strip-adapter';

/**
 * The one denial: any save the billing gate refuses, on any screen,
 * rises as a sheet. Mounted once beside the navigator; its act is the strip's.
 */
export function BillingDenialHost() {
  const { t, locale } = useI18n();
  const format = useFormat();
  const screen = useBillingStrip(useBillingStripAdapter());
  const billing = shellBillingOf(screen.read, shellBillingWords(t, locale), {
    format,
    now: Date.now(),
    audience: screen.audience,
  });
  const denial = screen.refusal === null ? null : billing.denialOf(screen.refusal.blocked);
  return (
    <BillingDenial
      denial={denial}
      words={billingDenialWords(t)}
      onAct={() => {
        if (denial?.act) screen.act(denial.act.go);
      }}
      onClose={screen.dismissRefusal}
      acting={screen.acting}
      failure={screen.failed ? billingActFailureWords(t, 'other') : null}
    />
  );
}
