'use client';
import { useLikelyMarket } from '@raylinea/data/react';
import { useState } from 'react';

/** Fewer digits can still become anything: the start of an address, a year. */
const ENOUGH_DIGITS = 3;

/** Digits with no country in front, which the server cannot read alone. */
function lacksCountry(typed: string): boolean {
  const text = typed.trim();
  return (
    /^[\d\s().-]+$/.test(text) &&
    !text.startsWith('00') &&
    text.replace(/\D/g, '').length >= ENOUGH_DIGITS
  );
}

/** One field for both ways to sign in. A number without its country takes the one shown beside it. */
export function useLogin(start = '') {
  const { markets: all, here } = useLikelyMarket();
  const markets = all.filter(({ isGeneral }) => !isGeneral);
  const [typed, setTyped] = useState(start);
  const [chosen, setChosen] = useState<string | null>(null);
  const needsCountry = markets.length > 0 && lacksCountry(typed);
  const marketCode = chosen ?? here?.marketCode ?? null;
  return {
    typed,
    setTyped,
    needsCountry,
    markets,
    marketCode,
    setMarketCode: setChosen,
    /** What the door's calls take. */
    sent: {
      login: typed.trim(),
      ...(needsCountry && marketCode !== null ? { marketCode } : {}),
    },
  };
}
export type Login = ReturnType<typeof useLogin>;
