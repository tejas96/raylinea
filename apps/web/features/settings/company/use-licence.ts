'use client';
import type { CompanyRegistration, TranslatedText } from '@raylinea/contracts';
import { type MarketRules, useSaveRegistration } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';
import { useState } from 'react';
import { useCheck } from '../../shared';

export interface Licence {
  readonly type: string;
  readonly number: string;
  readonly region: string;
  readonly issuer: string;
  readonly validUntil: string;
}

type Field = 'type' | 'region' | 'number';

const NONE: Licence = { type: '', number: '', region: '', issuer: '', validUntil: '' };

const startOf = (saved: CompanyRegistration | null, kinds: readonly { type: string }[]): Licence =>
  saved === null
    ? { ...NONE, type: kinds.length === 1 ? (kinds[0]?.type ?? '') : '' }
    : {
        type: saved.type,
        number: saved.number,
        region: saved.region ?? '',
        issuer: saved.issuer ?? '',
        validUntil: saved.validUntil ?? '',
      };

/** What is typed of one licence, what is wrong with it by the rules of the country, and how it is sent. */
export function useLicence(saved: CompanyRegistration | null, rules: MarketRules) {
  const { t, marketWords } = useReader();
  const save = useSaveRegistration();
  const check = useCheck<Field>();
  const kinds = rules.pack.identity.registrations;
  const start = startOf(saved, kinds);
  const [typed, setTyped] = useState(start);
  const kind = kinds.find(({ type }) => type === typed.type);
  const toSend = {
    type: typed.type,
    number: typed.number.trim(),
    region: kind?.isByRegion === true ? typed.region || null : null,
    issuer: typed.issuer.trim() || null,
    validUntil: kind?.ends === true ? typed.validUntil || null : null,
  };
  const numberWords = (reason: string): TranslatedText | null => {
    if (kind === undefined) return null;
    return reason === 'missing'
      ? t('settings.licenceNumberMissing')
      : marketWords(kind.format, `market.${kind.type}.format`);
  };
  const passes = () => {
    if (kind === undefined) return check.passes([['type', t('settings.licenceKindMissing')]]);
    const problems = rules.registrationProblems(toSend);
    const number = problems.find(({ field }) => field === 'number');
    const isRegionWrong = problems.some(({ field }) => field === 'region');
    return check.passes([
      ['region', isRegionWrong ? t('settings.licenceRegionMissing') : null],
      ['number', number === undefined ? null : numberWords(number.reason)],
    ]);
  };
  return {
    typed,
    kind,
    kinds,
    check,
    set: (part: Partial<Licence>) => setTyped({ ...typed, ...part }),
    clear: () => setTyped(start),
    isDirty: JSON.stringify(typed) !== JSON.stringify(start),
    isOut: save.pending,
    failure: save.failure,
    /** Answers whether it is saved. */
    send: async (): Promise<boolean> => {
      if (!passes()) return false;
      const answer = await save.run({ ...toSend, saved: saved ?? undefined });
      return answer.kind === 'done';
    },
  };
}
export type LicenceForm = ReturnType<typeof useLicence>;
