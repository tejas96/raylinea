'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { useMailMeant, useSettled } from '@raylinea/data/react';
import { useReader, useRich } from '@raylinea/i18n/react';
import { AnimatePresence, Input, Select, TextAct, Unfold } from '@raylinea/ui';
import { useMarketName } from '../../shared';
import type { Login } from './use-login';

interface LoginFieldProps {
  readonly of: Login;
  /** With `error` and `focusRequest`: what `useCheck().field` gives. */
  readonly onChange: (typed: string) => void;
  readonly error: TranslatedText | undefined;
  readonly focusRequest: number | undefined;
  /** A new account: a password manager then offers the address and not an account. */
  readonly isNew?: boolean;
}

/** An email address or a phone number. Typed as bare digits, it asks for the country under it. */
export function LoginField({ of: login, isNew = false, ...field }: LoginFieldProps) {
  const { t } = useReader();
  const rich = useRich();
  const nameOf = useMarketName();
  const meantBy = useMailMeant();
  const resting = useSettled(login.typed, 'save');
  // Only for a new account: who has one already is told by the server that it is another.
  const meant = isNew && resting === login.typed ? meantBy(login.typed) : null;
  const { typed, needsCountry, markets, marketCode, setMarketCode } = login;
  return (
    <div>
      <Input
        label={t('door.login')}
        name="username"
        autoComplete={isNew ? 'email' : 'username'}
        type="handle"
        inputMode="email"
        value={typed}
        {...field}
      />
      <AnimatePresence initial={false}>
        {meant === null ? null : (
          <Unfold key="meant">
            <span aria-live="polite" className="text-sm">
              {rich('door.mailMeant', {
                mail: meant,
                link: (words) => <TextAct onPress={() => field.onChange(meant)}>{words}</TextAct>,
              })}
            </span>
          </Unfold>
        )}
        {needsCountry ? (
          <Unfold key="country">
            <div className="pt-(--sp-2)">
              <Select
                ariaLabel={t('door.dialCode')}
                density="functional"
                value={marketCode ?? undefined}
                placeholder={t('door.chooseCountry')}
                onChange={setMarketCode}
                helper={t('door.dialOther')}
                options={markets.map((market) => ({
                  value: market.marketCode,
                  label: `${market.dialCode} ${nameOf(market)}`,
                }))}
              />
            </div>
          </Unfold>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
