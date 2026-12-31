'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  type FormatPack,
  operatorsForArea,
  papersAskedBy,
  siteLoadOf,
  siteLoadTyped,
} from '@raylinea/domain';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PowerCompany } from './paper-set-view';
import type { ResultReads } from './result-notes-of';
import { useSameData, useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import { useSupplyTold } from './use-supply-told';

/** Where solar is more than the site is allowed, as the Wiring step warns of it. */
function overOf(wiring: ResultReads['wiring']): PowerCompany['over'] {
  if (wiring.kind !== 'made') return null;
  for (const { fault } of wiring.value.warns) {
    if (fault.kind === 'over_load') return { kw: fault.kw, loadKw: fault.loadKw };
  }
  return null;
}

/** A load as it was typed. Words with no figure in them are no load that was taken away. */
function loadIn(typed: string): number | 'fault' {
  const load = siteLoadOf(siteLoadTyped(typed));
  return load ?? 'fault';
}

/** The power company of the site and the load that it allows: told here, and kept with the site. */
export function usePowerCompany({
  designId,
  opened,
  editable,
  open,
  wiring,
  kwp,
  formats: { utilities },
}: {
  readonly designId: string;
  readonly opened: DesignDetail | null;
  readonly editable: boolean;
  /** The two stand on the page now: it prints the papers for a power company. */
  readonly open: boolean;
  readonly wiring: ResultReads['wiring'];
  readonly kwp: number;
  readonly formats: Pick<FormatPack, 'utilities'>;
}): {
  readonly company: PowerCompany;
  /** Whether the site has what was told here; what it has not yet is sent, or sent again. */
  readonly keep: () => Promise<boolean>;
  /** Whether it has all of it now. */
  readonly isKept: () => boolean;
} {
  const { told, saving, tell, keep, isKept, drop } = useSupplyTold(designId, opened);
  /** A load as it was typed that no site can have: it is not told. */
  const [wrong, setWrong] = useState<string | null>(null);
  const isWrong = useRef(false);
  const refuse = useCallback((typed: string | null) => {
    isWrong.current = typed !== null;
    setWrong(typed);
  }, []);
  // What did not land goes with the page: opened again, it says what the site has.
  const letGo = useCallback(() => {
    refuse(null);
    drop();
  }, [refuse, drop]);
  useEffect(() => (open ? letGo : undefined), [open, letGo]);
  const site = opened?.site ?? null;
  const operator = told?.utilityOperator ?? site?.utilityOperator ?? null;
  const loadKw =
    told?.sanctionedLoadKw === undefined ? (site?.sanctionedLoadKw ?? null) : told.sanctionedLoadKw;
  const area = site?.area?.area ?? null;
  const operators = useMemo(() => {
    if (area === null) return operator === null ? null : [operator];
    const serve = operatorsForArea(utilities, area);
    return operator === null || serve.includes(operator) ? serve : [operator, ...serve];
  }, [utilities, area, operator]);
  const asked = useMemo(
    () => (operator === null ? null : papersAskedBy(utilities.papers, operator, kwp)),
    [utilities, operator, kwp],
  );
  const moves = useStableMoves<NonNullable<PowerCompany['tell']>>({
    operator: (utilityOperator) => {
      if (utilityOperator !== operator) tell({ utilityOperator });
    },
    load: (typed) => {
      const load = typed === null ? null : loadIn(typed);
      refuse(load === 'fault' ? typed : null);
      if (load !== 'fault' && load !== loadKw) tell({ sanctionedLoadKw: load });
    },
  });
  // The save writes the whole site, and one with no pin has none to write.
  const mayTell = editable && site !== null && site.pin !== null;
  const typed = wrong ?? (loadKw === null ? '' : String(loadKw));
  const company = useSameFields<PowerCompany>({
    ...{ operator, operators, asked },
    load: useSameData({ typed, wrong: wrong !== null }),
    over: useSameData(overOf(wiring)),
    tell: mayTell ? moves : null,
    saving: useSameFields(saving),
  });
  return {
    company,
    keep: async () => !isWrong.current && (await keep()),
    isKept: () => !isWrong.current && isKept(),
  };
}
