'use client';
import {
  type MinorUnits,
  minorUnits,
  minorUnitsOfDecimal,
  minorUnitsToDecimal,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { useCompanyPack } from './market';

/** Two in most currencies; what stands here until the market is known is never sent. */
const USUAL_DIGITS = 2;

/** An amount between the way it is kept, in the smallest unit as text, and the way a person types it. */
export interface MoneyText {
  /** As `useFormat().amountPlain` takes it. */
  readonly unitsOf: (amount: string) => MinorUnits;
  /** As a number field shows it. */
  readonly typedOf: (amount: string) => number;
  /** As the server takes it. */
  readonly keptOf: (typed: number) => string;
}

export function useMoneyText(): MoneyText {
  const pack = useCompanyPack();
  const digits = pack.kind === 'ready' ? pack.value.formats.minorUnitDigits : USUAL_DIGITS;
  return useMemo(
    () => ({
      unitsOf: (amount) => minorUnits(Number(amount)),
      typedOf: (amount) => Number(minorUnitsToDecimal(minorUnits(Number(amount)), digits)),
      keptOf: (typed) => String(minorUnitsOfDecimal(typed.toFixed(digits), digits)),
    }),
    [digits],
  );
}
