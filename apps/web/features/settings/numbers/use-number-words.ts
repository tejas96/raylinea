'use client';
import type { NumberSeries, TranslatedText } from '@raylinea/contracts';
import type { NumberCheck } from '@raylinea/data/react';
import { ALL_NUMBER_KINDS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';

/** The name of a kind of paper, and what is wrong with its numbers. */
export function useNumberWords() {
  const t = useT();
  const nameOf = (kind: string): string => {
    const known = ALL_NUMBER_KINDS.find((each) => each === kind);
    return known === undefined ? kind : t(`numberKind.${known}`);
  };
  return {
    nameOf,
    problemOf: (
      { problem, preview, most, other }: NumberCheck,
      { lowestNext }: NumberSeries,
    ): TranslatedText | undefined => {
      switch (problem) {
        case null:
          return undefined;
        case 'longerThanAllowed':
          return t('numberProblem.longerThanAllowed', { most: most ?? 0, count: preview.length });
        case 'sameAsOther':
          return t('numberProblem.sameAsOther', { kind: nameOf(other ?? '') });
        case 'numberGiven':
          return t('numberProblem.numberGiven', { lowest: lowestNext });
        default:
          return t(`numberProblem.${problem}`);
      }
    },
  };
}
