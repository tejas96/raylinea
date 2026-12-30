'use client';
import { useMemo } from 'react';
import type { WiringSaid } from './approval-lines';
import type { WiringFacts } from './use-wiring-facts';
import type { WiringWorks } from './use-wiring-works';
import { checkRowsOf, faultRowsOf, waitsOf } from './wiring-list-rows';

/** Every fault and every check of the wiring that stands, as an engineer reads them before a sign. */
export function useWiringSaid(
  works: WiringWorks | null,
  { saltKm, overRod, supply, airOurs, rules }: WiringFacts,
  retry: () => void,
): WiringSaid | null {
  return useMemo(() => {
    if (works === null) return null;
    const from = {
      ...{ works, facts: { saltKm, overRod, supply, airOurs, rules } },
      ...{ editable: false, stands: true },
    };
    return {
      ...{ ...faultRowsOf(from), checks: checkRowsOf(from) },
      ...{ wiring: works.wiring, retry },
      waits: waitsOf(from) ?? (works.coming ? ('coming' as const) : null),
    };
  }, [works, saltKm, overRod, supply, airOurs, rules, retry]);
}
