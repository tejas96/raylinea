'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { ReactElement, Ref } from 'react';
import { StudioSteelAsk } from './StudioSteelAsk';
import { StudioSteelFeet } from './StudioSteelFeet';
import { StudioSteelFloor } from './StudioSteelFloor';
import { StudioSteelPergola, StudioSteelRibs } from './StudioSteelFrameSheets';
import { StudioSteelMaker } from './StudioSteelMaker';
import { StudioSteelTapFoot } from './StudioSteelTaps';

type RoofsStudio = Pick<StudioScreen, 'steel' | 'moves' | 'canUndo' | 'units'>;

/**
 * The sheet a question of the card or More opened, or the legs that
 * met a thing (`E01`, `E02`) while the steel rests, or the foot of taps on the 3D; `null` with none,
 * and the foot goes on to the card or the bar. Undo here is the studio's own: each answer was one
 * change.
 */
export function steelRoofSheet({
  studio,
  words,
  footRef,
}: {
  studio: RoofsStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}): ReactElement | null {
  const { roofs, moves } = studio.steel;
  const undo = { canUndo: studio.canUndo, onUndo: studio.moves.undo };
  if (roofs.tap !== null) {
    return (
      <StudioSteelTapFoot
        tap={roofs.tap}
        moves={roofs.moves}
        words={words}
        {...undo}
        onDone={moves.close}
        footRef={footRef}
      />
    );
  }
  if (roofs.ask !== null) {
    return (
      <StudioSteelAsk
        ask={roofs.ask}
        moves={roofs.moves}
        words={words}
        units={studio.units}
        {...undo}
        onClose={moves.close}
        footRef={footRef}
      />
    );
  }
  if (roofs.maker !== null) {
    return (
      <StudioSteelMaker
        {...roofs.maker}
        moves={roofs.moves}
        words={words}
        onClose={moves.close}
        footRef={footRef}
      />
    );
  }
  if (roofs.floor !== null) {
    return (
      <StudioSteelFloor
        floor={roofs.floor}
        moves={roofs.moves}
        words={words}
        units={studio.units}
        {...undo}
        onDone={moves.close}
        footRef={footRef}
      />
    );
  }
  if (roofs.pergola !== null) {
    return (
      <StudioSteelPergola
        pergola={roofs.pergola}
        units={studio.units}
        moves={roofs.moves}
        words={words}
        {...undo}
        onDone={moves.close}
        footRef={footRef}
      />
    );
  }
  if (roofs.ribs !== null) {
    return (
      <StudioSteelRibs
        ribs={roofs.ribs}
        moves={roofs.moves}
        words={words}
        {...undo}
        onDone={moves.close}
        onRails={moves.openCard}
        footRef={footRef}
      />
    );
  }
  if (roofs.feet !== null) {
    return (
      <StudioSteelFeet
        feet={roofs.feet}
        moves={roofs.moves}
        units={studio.units}
        {...{ words, footRef }}
      />
    );
  }
  return null;
}
