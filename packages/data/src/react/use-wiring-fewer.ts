'use client';
import {
  type GroundUnderRow,
  panelsComingOff,
  panelsTakenOut,
  type StudioDocument,
  type WiringRules,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { aKey } from '../client/creation-key';
import type { PanelSuns } from './use-panel-suns';

/** The design with only so many panels, those with the least sun gone: what an offer for fewer is made on. */
export function useWiringFewer(input: {
  readonly document: StudioDocument | null;
  readonly keep: number | null;
  readonly suns: PanelSuns;
  readonly groundUnder: GroundUnderRow;
  readonly rules: WiringRules;
}): StudioDocument | null {
  const { document, keep, suns, groundUnder, rules } = input;
  const { byRow } = suns;
  return useMemo(() => {
    if (document === null || keep === null) return null;
    const rows = document.panels?.rows ?? [];
    const sunOf = ({ row, cell }: { row: string; cell: number }) =>
      byRow?.get(row)?.worths[cell] ?? 1;
    const off = panelsComingOff(rows, keep, sunOf).map((panel) => ({
      ...panel,
      why: 'row' as const,
    }));
    return panelsTakenOut(document, off, groundUnder, aKey, rules);
  }, [document, keep, byRow, groundUnder, rules]);
}
