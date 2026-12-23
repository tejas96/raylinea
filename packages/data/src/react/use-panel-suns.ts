'use client';
import type { PanelKind, PanelRow } from '@raylinea/domain';
import type { PlacedRowSun } from '@raylinea/domain/studio-kernel';
import { useContext, useEffect, useRef, useState } from 'react';
import { SiteReaderContext } from './site-readers';
import type { PanelGround } from './use-panel-design';

/**
 * The sun of the rows as they stand, worked out off the page's thread each time a row,
 * a thing or a roof changes. The last one stays until the new one is in, so a number on the screen
 * changes once and never goes away in between.
 */
export interface PanelSuns {
  /** By the row's id; `null` before the first answer. */
  readonly byRow: ReadonlyMap<string, PlacedRowSun> | null;
  /** The rows have changed since `byRow` was worked out. */
  readonly coming: boolean;
  readonly failed: boolean;
}

const NOTHING: PanelSuns = { byRow: null, coming: false, failed: false };
let wish = 0;

export function usePanelSuns(
  ground: PanelGround | null,
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
): PanelSuns {
  const { panels: reader } = useContext(SiteReaderContext);
  const [suns, setSuns] = useState<PanelSuns>(NOTHING);
  const asked = useRef(0);
  useEffect(() => {
    if (ground === null) return;
    asked.current += 1;
    const ask = asked.current;
    if (rows.length === 0) {
      setSuns(NOTHING);
      return;
    }
    wish += 1;
    setSuns((was) => ({ ...was, coming: true }));
    void reader.suns({ ...ground, wish, rows, kinds }).then((found) => {
      // A newer ask has its own answer on the way.
      if (asked.current !== ask) return;
      setSuns((was) =>
        found === null
          ? { ...was, coming: false, failed: true }
          : { byRow: new Map(found.map((each) => [each.row, each])), coming: false, failed: false },
      );
    });
  }, [reader, ground, rows, kinds]);
  return suns;
}
