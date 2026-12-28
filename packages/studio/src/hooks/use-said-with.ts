'use client';
import type { ApprovalShown } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { useMemo } from 'react';
import type { SaidWith } from '../approval-said';
import { useWiringFigures } from './use-wiring-figures';

/** What the lines to check and the names on the house are said with, in the reader's format and units. */
export function useSaidWith(
  words: StudioCanvasWords,
  units: MeasurementSystem,
  shown: Pick<ApprovalShown, 'steel'> | null,
): SaidWith {
  const format = useFormat();
  const say = useWiringFigures(units);
  // With no steel no line speaks of a bay.
  const sagRodM = shown?.steel?.sagRodM ?? Number.POSITIVE_INFINITY;
  return useMemo(
    () => ({ words, format, units, say, sagRodM }),
    [words, format, units, say, sagRodM],
  );
}
