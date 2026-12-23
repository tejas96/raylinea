'use client';
import type { PanelKind, PanelRow, RoofWay } from '@raylinea/domain';
import { useContext, useEffect, useState } from 'react';
import { SiteReaderContext } from './site-readers';
import type { PanelGround } from './use-panel-design';

/**
 * The way a person walks on each flat roof with these rows on it, worked out only while
 * something reads it.
 */
export interface PanelWays {
  /** Of these rows; `null` until it is worked out, and while it is worked out again. */
  readonly now: readonly RoofWay[] | null;
  /** The last one worked out: it stays until the next is in, so a line that rests on it never blinks. */
  readonly last: readonly RoofWay[] | null;
}

const NOTHING: PanelWays = { now: null, last: null };
let wish = 0;

export function usePanelWays(
  ground: PanelGround | null,
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
  shown: boolean,
): PanelWays {
  const { panels: reader } = useContext(SiteReaderContext);
  const [ways, setWays] = useState<{
    readonly of: object;
    readonly ways: readonly RoofWay[];
  } | null>(null);
  useEffect(() => {
    if (ground === null || !shown) return;
    let wanted = true;
    wish += 1;
    void reader.ways({ ...ground, wish, rows, kinds }).then((found) => {
      if (wanted && found !== null) setWays({ of: rows, ways: found });
    });
    return () => {
      wanted = false;
    };
  }, [reader, ground, rows, kinds, shown]);
  if (!shown || ways === null) return NOTHING;
  return { now: ways.of === rows ? ways.ways : null, last: ways.ways };
}
