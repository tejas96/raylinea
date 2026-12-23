'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { StudioSaveLine } from './StudioSaveMark';
import { StudioSteelAwayLine } from './StudioSteelAway';
import { StudioSteelLookLine } from './StudioSteelLook';
import { StudioSteelSheetNote } from './StudioSteelSheets';
import { StudioSteelTapLine } from './StudioSteelTaps';
import { StudioSteelWalkLine } from './StudioSteelWalkLine';

/**
 * The Structure step's lines under the head, at the top, never at the foot (with their
 * acts on a laptop; a phone takes those at the foot) — no connection (`E08`), only looking (`E09`,
 * `E10`), what changed while away, a walkway with no rail, a sheet's note, and the hint of taps on the
 * roof.
 */
export function StudioSteelHeadLines({
  studio,
  words,
  phone,
}: {
  studio: SteadyStudio;
  words: StudioCanvasWords;
  phone: boolean;
}) {
  const { steel, units } = studio;
  return (
    <>
      <StudioSaveLine editing={studio.editing} saving={studio.saving} words={words} />
      <StudioSteelLookLine here={steel.here} editing={studio.editing} words={words} />
      <StudioSteelAwayLine steel={steel} words={words} phone={phone} />
      <StudioSteelWalkLine steel={steel} words={words} units={units} phone={phone} />
      <StudioSteelSheetNote steel={steel} words={words} units={units} phone={phone} />
      <StudioSteelTapLine steel={steel} words={words} />
    </>
  );
}
