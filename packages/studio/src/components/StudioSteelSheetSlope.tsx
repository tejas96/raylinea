'use client';
import type { SteelSlopeView, SteelSplitView } from '@raylinea/data/react';
import { type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, Slider, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { StudioPanelsNotice } from './StudioPanelsNotice';
import { type SheetStudio, StudioSteelSheetFrame } from './StudioSteelSheetFrame';

const CM_IN_M = 100;

/**
 * A floor that falls to its drain: taken as level until a person sets
 * the fall once; then each leg gets its own length, so the panels stay level, and the front legs of the
 * rows here say how long. *Level* takes it back. One Undo step each.
 */
export function StudioSteelSheetSlope({
  slope,
  studio,
  words,
  footRef,
}: {
  slope: SteelSlopeView;
  studio: SheetStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const t = useTranslate();
  const format = useFormat();
  const own = words.steel.rows.slope;
  const { moves } = studio.steel.hand;
  const editable = studio.editing.kind === 'editor';
  const oneIn = slope.fallIn ?? slope.start;
  const said = (n: number) => own.oneIn(format.number(n));
  const length = (metres: number) => format.steelLength(metres, studio.units);
  return (
    <StudioSteelSheetFrame
      name="slope"
      title={own.title}
      scope={null}
      extra={
        slope.fallIn === null || !editable ? null : (
          <Button variant="ghost" size="md" onClick={() => moves.fall(null)}>
            {own.level}
          </Button>
        )
      }
      {...{ studio, words, footRef }}
    >
      <div className="hg-sheet-row hg-steel-number" data-open="true">
        <div className="hg-sheet-row-head">
          <span className="hg-sheet-row-label">{own.by}</span>
          <span className="hg-sheet-row-value">
            <span className="hg-sheet-number-value">
              {slope.fallIn === null ? own.level : said(oneIn)}
            </span>
          </span>
        </div>
        <Slider
          value={oneIn}
          min={slope.min}
          max={slope.max}
          step={10}
          label={own.by}
          labelSpokenOnly
          format={said}
          mark={slope.start}
          words={sliderWords(t)}
          disabled={!editable}
          onCommit={(value) => moves.fall(value)}
        />
      </div>
      {slope.fallIn === null ? (
        <p className="hg-steel-hand-line">{own.isLevel}</p>
      ) : (
        <p className="hg-steel-hand-line">
          {own.perMetre(format.withUnit(Math.round((CM_IN_M / slope.fallIn) * 10) / 10, 'cm'))}{' '}
          {slope.legsM === null ? null : own.legs(length(slope.legsM[0]), length(slope.legsM[1]))}
        </p>
      )}
      <p className="hg-steel-hand-line">{own.string}</p>
    </StudioSteelSheetFrame>
  );
}

/**
 * A row a slab joint crosses, named by its number while the camera stands close on
 * the joint there: split it in the gap between two panels there, the Panels step's own split, the
 * halves standing apart, or say the joint is not there. Each row the joint crosses asks once. An offer,
 * so it has ×, which means *not now*.
 */
export function StudioSteelSheetSplit({
  split,
  studio,
  words,
  footRef,
}: {
  split: SteelSplitView;
  studio: Pick<SheetStudio, 'steel' | 'units'>;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const own = words.steel.rows.split;
  const { moves } = studio.steel.hand;
  return (
    <StudioPanelsNotice
      title={own.title(split.name)}
      lines={[
        own.why(format.steelLength(split.apartM, studio.units)),
        ...(split.off > 0 ? [own.off(split.off)] : []),
      ]}
      words={words}
      footRef={footRef}
      onClose={moves.notHere}
      wide
      act={
        <>
          <Button variant="ghost" size="md" onClick={moves.notHere}>
            {own.notHere}
          </Button>
          <Button variant="primary" size="md" onClick={moves.split}>
            {own.split(split.first, split.second)}
          </Button>
        </>
      }
    />
  );
}
