'use client';
import type { BomCostAsk, BomLineMoneyWire } from '@raylinea/contracts';
import {
  type BomGroupName,
  type BomOwn,
  type BoughtTerms,
  boughtKeyOf,
  mapRead,
  NOTHING_SAID,
  NOTHING_STANDS,
  ownItemKeyOf,
  type StandingTerms,
  termsThatCount,
} from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { pricesTroubleOf, saidOf, savedBeside } from './bom-money-of';
import type { BomPricesTrouble, BomSavedRate } from './bom-money-view';
import { beyondSaved, differing, savedInSight, type Terms } from './bom-rates-held';
import { useRepositories } from './context';
import { useRead } from './read';
import { useConnection } from './use-connection';
import { useSettled } from './use-settled';
import { useTenantId } from './use-tenant-id';

const ASK_WAIT_MS = 300;
const LOADING = { kind: 'loading' } as const;

/** What an item costs while it is still typed in the form. */
export interface BomItemCost {
  /** `null`: it has no rate, or no answer came (`asking`: it is on its way). */
  readonly cost: BomLineMoneyWire['cost'];
  readonly asking: boolean;
  /** Why no answer is here; `null`: it is, or it is on its way. */
  readonly trouble: BomPricesTrouble | null;
  /** The rate and the tax that count: what is typed, else what stands for this name and unit. */
  readonly counts: Pick<BoughtTerms, 'rate' | 'taxPct'>;
  readonly saved: BomSavedRate;
  /** What is typed is not what the company has: it may be saved for all designs too. */
  readonly beyond: boolean;
  /** What was in sight of it, which a rate typed here was typed over; `null` before an answer. */
  readonly seen: StandingTerms | null;
}

interface Answer {
  readonly key: string;
  readonly line: BomLineMoneyWire | undefined;
  readonly tooLarge: boolean;
}

interface InSight {
  readonly key: string;
  readonly terms: StandingTerms;
}

/** What the form showed of what stands by a name: what is typed first, before the name, hides it. */
function useInSight(key: string, known: StandingTerms | undefined, typed: Terms) {
  const [last, setLast] = useState<InSight | null>(null);
  if (known === undefined) return null;
  const before = last?.key === key ? last.terms : NOTHING_STANDS;
  const hidden = (field: keyof BoughtTerms) => typed[field] !== undefined;
  const now: StandingTerms = {
    design: {
      rate: (hidden('rate') ? before : known).design.rate,
      taxPct: (hidden('taxPct') ? before : known).design.taxPct,
      supplier: known.design.supplier,
    },
    saved: savedInSight(known, { typed, trouble: null }, before.saved),
  };
  const moved =
    last?.key !== key ||
    differing(before.design, now.design).length + differing(before.saved, now.saved).length > 0;
  if (moved) setLast({ key, terms: now });
  return moved ? now : before;
}

/** The sums of an item that is not in the BOM yet, asked of the server as every other. */
export function useBomItemCost(
  designId: string,
  item: Pick<BomOwn, 'name' | 'unit' | 'order'> & { readonly group: BomGroupName },
  typed: { readonly rate?: number; readonly taxPct?: number },
  allowed: boolean,
): BomItemCost {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const { online } = useConnection();
  const { group, order } = item;
  const thing = { of: 'part', key: ownItemKeyOf(item) } as const;
  const typedTerms = saidOf(typed);
  const { rate, taxPct } = typedTerms;
  const line: BomCostAsk['lines'][number] = {
    ...{ group, thing, amount: order, tax: 'other', counts: true },
    typed: { ...(rate && { rate }), ...(taxPct && { taxPct }) },
  };
  const ask = JSON.stringify({ lines: [line], design: null } satisfies BomCostAsk);
  const settled = useSettled(ask, ASK_WAIT_MS);
  const query = useQuery({
    queryKey: [...queryKeys.studio.design(tenantId, designId), 'bom-item-cost', settled],
    queryFn: async ({ signal }): Promise<Answer> => {
      const asked: BomCostAsk = JSON.parse(settled);
      const { lines, tooLarge } = await repositories.bom.cost(designId, asked, signal);
      const [of] = asked.lines;
      return { key: of === undefined ? '' : boughtKeyOf(of.thing), line: lines[0], tooLarge };
    },
    enabled: allowed && tenantId !== '' && online,
    staleTime: 0,
    gcTime: 0,
  });
  const read = useRead(query);
  const [last, setLast] = useState<Answer | null>(null);
  if (read.kind === 'ready' && read.value !== last) setLast(read.value);
  // While a rate is typed, what is known of the same name still stands.
  const key = boughtKeyOf(thing);
  const known = last?.key === key ? last.line : undefined;
  const seen = useInSight(key, known, typedTerms);
  const now = settled === ask ? read : LOADING;
  const cost = now.kind === 'ready' ? (now.value.line?.cost ?? null) : null;
  const asking = online && allowed && now.kind === 'loading';
  const trouble = useMemo(
    () =>
      allowed
        ? pricesTroubleOf(
            mapRead(read, ({ tooLarge }) => ({ tooLarge })),
            online,
          )
        : null,
    [allowed, read, online],
  );
  return useMemo(() => {
    const terms = known === undefined ? NOTHING_SAID : termsThatCount(known);
    return {
      ...{ cost, asking, trouble },
      counts: { rate: rate ?? terms.rate, taxPct: taxPct ?? terms.taxPct },
      saved: savedBeside(rate ?? terms.rate, known),
      beyond: Object.keys(beyondSaved({ rate, taxPct }, known?.saved ?? NOTHING_SAID)).length > 0,
      seen,
    };
  }, [known, seen, cost, asking, trouble, rate, taxPct]);
}
