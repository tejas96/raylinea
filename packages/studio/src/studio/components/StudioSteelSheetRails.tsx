'use client';
import { type SteelRailsView, steelLengthTypingOf } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Switch, useFormat } from '@raylinea/ui';
import { type Ref, useState } from 'react';
import { StudioSteelNumber } from './StudioSteelNumber';
import { type SheetStudio, StudioSteelSheetFrame } from './StudioSteelSheetFrame';
import { StudioSteelValue } from './StudioSteelValue';

/**
 * A rail's supports: apart in the middle of the row and, closer, near the roof's
 * edges, where the wind pulls harder — the frame's rail table, which the maker lays in the worker.
 * *Why?* opens the reason with where the edge strip and the spacings come from; the switch *Same
 * spacing everywhere* puts the edges back to the middle's, and off gives the edges their own spacing,
 * the middle's to start with, for the slider above. Each change is one Undo step.
 */
export function StudioSteelSheetRails({
  rails,
  studio,
  words,
  footRef,
}: {
  rails: SteelRailsView;
  studio: SheetStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const [why, setWhy] = useState(false);
  const own = words.steel.rails.supports;
  const { moves } = studio.steel.hand;
  const editable = studio.editing.kind === 'editor';
  const typing = steelLengthTypingOf(studio.units);
  // A reader who may only look reads each spacing as it stands (`E09`).
  const said = (metres: number) => format.steelLength(metres, studio.units);
  const number = { ...words, marks: words.steel.marks };
  const sub =
    rails.roof === null ? null : own.where(words.steel.roofs.roofName(rails.roof), rails.row);
  return (
    <StudioSteelSheetFrame
      name="rails"
      title={own.title}
      sub={sub}
      scope={null}
      {...{ studio, words, footRef }}
    >
      {editable ? (
        <StudioSteelNumber
          name={own.middle}
          length={rails.middle}
          units={studio.units}
          typing={typing}
          words={number}
          onSet={moves.railMiddle}
          onAuto={() => moves.railMiddle(null)}
        />
      ) : (
        <StudioSteelValue name={own.middle} value={said(rails.middle.metres)} />
      )}
      {rails.strip === null ? (
        <p className="hg-steel-hand-line">{own.noStrip}</p>
      ) : (
        <>
          {editable ? (
            <StudioSteelNumber
              name={own.edges}
              length={rails.edges}
              units={studio.units}
              typing={typing}
              words={number}
              onSet={moves.railEdges}
              onAuto={moves.railSame}
            />
          ) : (
            <StudioSteelValue name={own.edges} value={said(rails.edges.metres)} />
          )}
          <p className="hg-steel-hand-line">{own.why(rails.closer)}</p>
          {why ? (
            <p className="hg-steel-hand-line" role="note">
              {own.stripFrom(rails.strip.source)} {own.spacingFrom(rails.source)}
            </p>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setWhy(true)}>
              {own.whyOpen}
            </Button>
          )}
          {editable ? (
            <Switch
              checked={rails.same}
              label={own.same}
              toggleAt="end"
              onChange={(same) => (same ? moves.railSame() : moves.railEdges(rails.middle.metres))}
            />
          ) : null}
        </>
      )}
    </StudioSteelSheetFrame>
  );
}
