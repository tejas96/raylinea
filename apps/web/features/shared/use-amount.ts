'use client';
import { useMoneyText } from '@raylinea/data/react';
import { useFormat } from '@raylinea/ui';
import { useCallback } from 'react';

/** An amount as the server keeps it, written as people read it: "1850050" is ₹18,500.50. */
export function useAmount(): (amount: string) => string {
  const format = useFormat();
  const { unitsOf } = useMoneyText();
  return useCallback((amount: string) => format.amountPlain(unitsOf(amount)), [format, unitsOf]);
}
