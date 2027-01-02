'use client';
import type { TimelineEvent, TranslatedText } from '@raylinea/contracts';
import { ALL_EVENT_TYPES, ROLE_PRESETS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { useMemo } from 'react';

export interface EventWords {
  /** What happened: "To-do moved to another day". */
  readonly sentenceOf: (type: string) => TranslatedText;
  /** The role a person had then: the company's own name for it, or the reader's word for a ready one. */
  readonly roleOf: (role: string) => string;
  /** Who did it, with their own name while they worked as somebody else. */
  readonly personOf: (event: Pick<TimelineEvent, 'actor' | 'actingName'>) => string;
}

export function useEventWords(): EventWords {
  const t = useT();
  return useMemo(
    () => ({
      sentenceOf: (type) => {
        const known = ALL_EVENT_TYPES.find((each) => each === type);
        return known === undefined ? t('history.unknown') : t(`event.${known}`);
      },
      roleOf: (role) => {
        const ready = ROLE_PRESETS.find((each) => each === role);
        return ready === undefined ? role : t(`role.${ready}`);
      },
      personOf: ({ actor: { name }, actingName }) => {
        if (name === null) return t('history.system');
        return actingName === null ? name : t('history.byActing', { who: actingName, as: name });
      },
    }),
    [t],
  );
}
