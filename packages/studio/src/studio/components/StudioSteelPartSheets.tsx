'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { ReactNode, Ref } from 'react';
import { StudioSteelPartHeight } from './StudioSteelPartHeight';
import { StudioSteelPartOut, StudioSteelPartPlace } from './StudioSteelPartPlace';
import { StudioSteelPartShape } from './StudioSteelPartShape';

type LegStudio = Pick<StudioScreen, 'steel' | 'canUndo' | 'moves' | 'units' | 'numberEntry'>;

/**
 * What a picked leg opens at the foot: its section (`M08`), its row's height (`M19`), the
 * line while legs are placed (`M16`, `M25`), and a leg taken out (`M17`). `null` with none of them open.
 */
export function steelLegSheet({
  studio,
  words,
  footRef,
}: {
  studio: LegStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}): ReactNode {
  const { legs, foot } = studio.steel;
  if (legs.shape !== null)
    return <StudioSteelPartShape sheet={legs.shape} {...{ studio, words, footRef }} />;
  if (legs.height !== null)
    return <StudioSteelPartHeight sheet={legs.height} {...{ studio, words, footRef }} />;
  if (legs.placing !== null) return <StudioSteelPartPlace {...{ studio, words, footRef }} />;
  if (foot?.kind === 'leg_out')
    return <StudioSteelPartOut said={foot.said} {...{ studio, words, footRef }} />;
  return null;
}
