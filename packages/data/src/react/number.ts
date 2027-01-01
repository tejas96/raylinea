'use client';
import type { NumberSeries } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useWrite } from './write';

/** Each kind of paper with its format, its next number and how that is printed. */
export function useNumberSeries(): Read<readonly NumberSeries[]> {
  const { number } = useRepositories();
  return useCompanyRead(['number'], number.list);
}

/** A refusal `NUMBER_GIVEN` says in `lowest` the first number that is still free. */
export function useChangeNumberSeries() {
  const { number } = useRepositories();
  return useWrite(number.change);
}
