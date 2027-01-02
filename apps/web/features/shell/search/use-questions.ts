'use client';
import { areaWords } from '@raylinea/i18n/react';
import { useGo, useHelp } from '../../shared';
import type { SearchAct } from './use-found';

const { useT } = areaWords('help');

/** What the help answers this person, and the letter to us for what it does not. */
export function useQuestions(onWrite: () => void): readonly SearchAct[] {
  const t = useT();
  const go = useGo();
  return [
    ...useHelp().map(
      ({ key, ask, finds }): SearchAct => ({
        key: `help-${key}`,
        label: ask(t),
        finds: finds(t),
        glyph: 'info',
        act: () => go(`/help/${key}`),
      }),
    ),
    {
      key: 'write',
      label: t('help.writeAct'),
      finds: t('find.write'),
      glyph: 'comment',
      act: onWrite,
    },
  ];
}
