import type { TranslatedText } from '@raylinea/contracts';
import type { Tier } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { TIER_LABEL } from './invoice-document';

/**
 * The plans screen's words. Plan names are `TIER_LABEL`'s; the limits'
 * labels, the cycle and the sets are the pricing page's own (`PRICING`); the plan region's pairs
 * are Billing's (`BILLING_HOME`). A figure sits in a sentence as domain's `FIGURE_SLOT`, so the
 * reader's language places it and the screen draws it with its digits in step.
 */

type T = Translator['t'];

export const PLAN_SELECTION = {
  /** The in-app notice the cycle's end sends when a scheduled change met changed usage. */
  noticeTitle: /*i18n*/ { id: 'Your plan moved to {plan}' },
  noticeBody: /*i18n*/ {
    id: 'Your usage changed after you confirmed. Billing shows what the new plan blocks. Reading and exporting stay open.',
  },
} satisfies Record<string, MessageRef>;

/** A plan's name: the same in every language. */
export function tierName(tier: Tier): TranslatedText {
  return TIER_LABEL[tier] as TranslatedText;
}

/**
 * The in-app `system` notice the cycle's end sends when a scheduled change moved the plan after
 * the usage under its preview changed (the tenant is told if the picture changed).
 */
export function planChangeNoticeWords(
  t: T,
  change: { readonly tier: Tier },
): { title: TranslatedText; body: TranslatedText } {
  return {
    title: t(PLAN_SELECTION.noticeTitle, { plan: tierName(change.tier) }),
    body: t(PLAN_SELECTION.noticeBody),
  };
}
