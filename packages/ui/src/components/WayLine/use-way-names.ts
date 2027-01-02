import type { TranslatedText } from '@raylinea/contracts';
import type { WayPart } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';

/** What each part of the way is called. */
export function useWayNames(): Readonly<Record<WayPart, TranslatedText>> {
  const t = useT();
  return {
    lead: t('way.lead'),
    quote: t('way.quote'),
    proposal: t('way.proposal'),
    project: t('way.project'),
    powerOn: t('way.powerOn'),
    service: t('way.service'),
  };
}
