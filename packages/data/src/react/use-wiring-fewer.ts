'use client';
import {
  type GroundUnderRow,
  panelsComingOff,
  panelsTakenOut,
  type StudioDocument,
  type SunKept,
  type WiringRules,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { aKey } from '../client/creation-key';

/** The design with only so many panels, those with the least sun gone: what an offer for fewer is made on. */
export function useWiringFewer(input: {
  readonly document: StudioDocument | null;
  readonly keep: number | null;
  /** The sun each panel gets. */
  readonly sunOf: SunKept;
  readonly groundUnder: GroundUnderRow;
  readonly rules: WiringRules;
}): StudioDocument | null {
  const { document, keep, sunOf, groundUnder, rules } = input;
  return useMemo(() => {
    if (document === null || keep === null) return null;
    const rows = document.panels?.rows ?? [];
    const off = panelsComingOff(rows, keep, sunOf).map((panel) => ({
      ...panel,
      why: 'row' as const,
    }));
    return panelsTakenOut(document, off, groundUnder, aKey, rules);
  }, [document, keep, sunOf, groundUnder, rules]);
}
