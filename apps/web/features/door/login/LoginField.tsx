'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { useReader } from '@raylinea/i18n/react';
import { AnimatePresence, Input, Select, Unfold } from '@raylinea/ui';
import { useMarketName } from '../use-market-name';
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
  const nameOf = useMarketName();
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
        {needsCountry ? (
          <Unfold key="country">
            <div className="pt-(--sp-2)">
              <Select
                ariaLabel={t('door.dialCode')}
                density="functional"
                value={marketCode ?? undefined}
                placeholder={t('door.chooseCountry')}
                onChange={setMarketCode}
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
