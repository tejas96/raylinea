'use client';
import type { CompanyAccount } from '@raylinea/contracts';
import { type MarketRules, useSaveAccount } from '@raylinea/data/react';
import type { AccountProblem } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { Input, Text } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, useCheck } from '../../shared';

interface AccountPanelProps {
  readonly saved: CompanyAccount | null;
  readonly open: boolean;
  readonly onClose: () => void;
  readonly rules: MarketRules;
}

const VALUE_MAX = 260;

/** An account as the country writes one. Its numbers are checked as they are sent, and again by the server. */
export function AccountPanel({ saved, open, onClose, rules }: AccountPanelProps) {
  const { t, marketWords, language } = useReader();
  const { market, payments } = rules.pack;
  const save = useSaveAccount();
  const check = useCheck<string>();
  const start: Readonly<Record<string, string>> = saved?.whole ?? {};
  const [typed, setTyped] = useState(start);
  const specs = payments.accountFields;
  const countryOf = (code: string) =>
    new Intl.DisplayNames(language, { type: 'region' }).of(code) ?? code;
  const wordsOf = (problem: AccountProblem, said: string) => {
    if (problem.reason === 'missing') return t('settings.accountMissing', { name: said });
    if (problem.reason === 'unknownCountry')
      return t('settings.ibanCountry', { country: problem.country });
    if (problem.reason !== 'wrongLength') return t('settings.accountWrong');
    const { typedSigns: count, signs, country } = problem;
    return t('settings.ibanLength', { count, right: String(signs), country: countryOf(country) });
  };
  const isDirty = specs.some(({ name }) => (typed[name] ?? '') !== (start[name] ?? ''));
  const send = async (): Promise<void> => {
    const { problems } = rules.checkAccount(typed);
    const passes = check.passes(
      specs.map(({ name, label, format }) => {
        const problem = problems.find(({ field }) => field === name);
        if (problem === undefined) return [name, null] as const;
        if (problem.reason === 'malformed' && format !== null)
          return [name, marketWords(format, `market.${market}.account.${name}.format`)];
        return [name, wordsOf(problem, marketWords(label, `market.${market}.account.${name}`))];
      }),
    );
    if (!passes) return;
    const fields = Object.fromEntries(specs.map(({ name }) => [name, typed[name]?.trim() ?? '']));
    const answer = await save.run({ fields, saved: saved ?? undefined });
    if (answer.kind === 'done') onClose();
  };
  return (
    <FormPanel
      open={open}
      title={saved === null ? t('settings.accountAdd') : t('settings.accountChange')}
      act={saved === null ? t('settings.accountAdd') : undefined}
      isDirty={isDirty}
      isOut={save.pending}
      failure={save.failure}
      onSend={() => void send()}
      onClose={() => {
        setTyped(start);
        onClose();
      }}
    >
      {specs.map(({ name, label, example, isRequired, format }, at) => {
        const said = marketWords(label, `market.${market}.account.${name}`);
        return (
          <Input
            key={name}
            label={isRequired ? said : t('settings.mayBeEmpty', { name: said })}
            placeholder={example}
            type={name === 'holder' || name === 'bank' ? 'text' : 'handle'}
            maxLength={VALUE_MAX}
            value={typed[name] ?? ''}
            {...check.field(
              name,
              (value: string) => setTyped({ ...typed, [name]: value }),
              at === 0 && open,
            )}
            helper={
              format === null
                ? undefined
                : marketWords(format, `market.${market}.account.${name}.format`)
            }
          />
        );
      })}
      <Text color="secondary">{t('settings.accountTold')}</Text>
    </FormPanel>
  );
}
