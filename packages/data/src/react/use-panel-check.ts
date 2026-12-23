'use client';
import type {
  PanelFault,
  PanelMarketFacts,
  PanelRow,
  RoofFacts,
  StudioDocument,
} from '@raylinea/domain';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SiteReaderContext } from './site-readers';

const NO_FAULTS: readonly PanelFault[] = [];
const NO_ROWS: readonly PanelRow[] = [];

/**
 * The placed panels that no longer fit, checked off the page's thread after each
 * change, in every step. Until a check is in, the last one stands for the rows that have not changed
 * since: a mark is never left on a row a person has just put right.
 */
export function usePanelCheck(input: {
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  readonly panel: PanelMarketFacts;
  readonly latitude: number;
}): readonly PanelFault[] {
  const { document, facts, panel, latitude } = input;
  const { panels: reader } = useContext(SiteReaderContext);
  const [checked, setChecked] = useState<{
    readonly rows: ReadonlySet<PanelRow>;
    readonly faults: readonly PanelFault[];
  } | null>(null);
  const asked = useRef(0);
  const rows = document?.panels?.rows ?? NO_ROWS;
  useEffect(() => {
    asked.current += 1;
    const ask = asked.current;
    if (document === null || rows.length === 0) return;
    void reader.check({ document, facts, panel, latitude }).then((faults) => {
      // `null`: a newer ask passed it by, or it failed; the marks that stand stay.
      if (asked.current === ask && faults !== null) setChecked({ rows: new Set(rows), faults });
    });
  }, [reader, document, rows, facts, panel, latitude]);
  return useMemo(() => {
    if (checked === null || checked.faults.length === 0) return NO_FAULTS;
    const same = new Set(rows.filter((row) => checked.rows.has(row)).map((row) => row.id));
    const faults = checked.faults.filter((fault) => same.has(fault.row));
    return faults.length === 0 ? NO_FAULTS : faults;
  }, [checked, rows]);
}
