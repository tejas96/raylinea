'use client';
import type { PanelCardView, PanelsMoves } from '@raylinea/data/react';
import { numberFieldWords, type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { IconButton, NumberField, ShellGlyph, Slider } from '@raylinea/ui';
import { useState } from 'react';
import { useOwnSize } from '../hooks/use-own-size';
import { useSliderWords } from '../hooks/use-slider-words';
import { boxOnDigit } from './slider-digit';

/**
 * How many: the slider first, one panel a step, with the points a person cares
 * about under it; the small keyboard turns it into two boxes that follow each other, panels and kWp. A
 * digit typed on the slider opens the panels' box, because the slider counts panels.
 */
export function StudioPanelsMany({
  card,
  moves,
  words,
}: {
  card: PanelCardView;
  moves: PanelsMoves;
  words: StudioCanvasWords['panel'];
}) {
  const t = useTranslate();
  const [row, size] = useOwnSize<HTMLFieldSetElement>();
  const ticks = useSliderWords(card, words, size?.width ?? null);
  const waits = card.status !== 'laid';
  const [asked, setAsked] = useState<{
    readonly box: 'panels' | 'kwp';
    readonly digit: string | null;
  }>({
    box: 'kwp',
    digit: null,
  });
  const type = (box: 'panels' | 'kwp', digit: string | null) => {
    setAsked({ box, digit });
    moves.typeHowMany(true);
  };
  const onKeyDown = boxOnDigit(card.typing, (digit) => type('panels', digit));
  const focusOf = (box: 'panels' | 'kwp') => (asked.box === box ? { focusRequest: 1 } : {});
  const draftOf = (box: 'panels' | 'kwp') =>
    asked.box === box && asked.digit !== null ? { startDraft: asked.digit } : {};
  return (
    <fieldset ref={row} className="hg-panels-many" aria-label={words.howMany} onKeyDown={onKeyDown}>
      <span className="hg-panels-many-head">
        <span className="hg-panels-line">{words.howMany}</span>
        {card.typing ? null : waits ? (
          <span className="hg-panel-bone" data-short="true" />
        ) : (
          <b className="hg-panels-count">{words.panels(card.count)}</b>
        )}
        <IconButton
          label={card.typing ? words.slideSize : words.typeSize}
          variant="ghost"
          pressed={card.typing}
          disabled={waits}
          onClick={() => (card.typing ? moves.typeHowMany(false) : type('kwp', null))}
        >
          <ShellGlyph name="keyboard" size="md" />
        </IconButton>
      </span>
      {card.typing ? (
        <span className="hg-panels-boxes">
          <NumberField
            label={words.panelsBox}
            labelSpokenOnly
            value={card.count}
            min={card.least}
            max={card.fits}
            step={1}
            precision={0}
            unit={words.panelsUnit}
            density="functional"
            steppers={false}
            commits="as-typed"
            words={numberFieldWords(t)}
            {...focusOf('panels')}
            {...draftOf('panels')}
            onCommit={moves.wantPanels}
          />
          <NumberField
            label={words.kwpBox}
            labelSpokenOnly
            value={card.kwp}
            min={card.leastKwp}
            max={card.fitsKwp}
            step={0.1}
            precision={1}
            unit="kWp"
            density="functional"
            steppers={false}
            commits="as-typed"
            words={numberFieldWords(t)}
            {...focusOf('kwp')}
            onCommit={moves.wantKwp}
          />
        </span>
      ) : (
        <Slider
          value={waits ? 1 : card.count}
          min={waits ? 1 : card.least}
          max={Math.max(card.fits, 1)}
          step={1}
          nudge="step"
          label={words.howMany}
          labelSpokenOnly
          disabled={waits || card.fits <= 1}
          format={(count) => words.panels(count)}
          words={sliderWords(t)}
          ticks={waits ? [] : ticks}
          onInput={moves.wantPanels}
        />
      )}
    </fieldset>
  );
}
