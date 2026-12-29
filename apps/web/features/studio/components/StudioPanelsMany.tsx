'use client';
import type { PanelCardView, PanelsMoves } from '@raylinea/data/react';
import { numberFieldWords, type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { IconButton, NumberField, ShellGlyph, Slider } from '@raylinea/ui';
import { useState } from 'react';
import { useOwnSize } from '../../../lib/use-own-size';
import { useSliderWords } from '../hooks/use-slider-words';
import { boxOnDigit } from './slider-digit';

/** The box a person asked for, and the digit typed on the slider that opened it. */
interface BoxAsked {
  readonly box: 'panels' | 'kwp';
  readonly digit: string | null;
}

/** The two boxes, each following the other. */
function Boxes({
  boxes,
  waits,
  asked,
  moves,
  words,
}: {
  boxes: PanelCardView;
  /** Their most is the last layout's, and the next one is on its way: it caps what is typed now. */
  waits: boolean;
  asked: BoxAsked | null;
  moves: PanelsMoves;
  words: StudioCanvasWords['panel'];
}) {
  const t = useTranslate();
  const focusOf = (box: BoxAsked['box']) => (asked?.box === box ? { focusRequest: 1 } : {});
  const draftOf = (box: BoxAsked['box']) =>
    asked?.box === box && asked.digit !== null ? { startDraft: asked.digit } : {};
  return (
    <span className="hg-panels-boxes">
      <NumberField
        label={words.panelsBox}
        labelSpokenOnly
        value={boxes.count}
        min={boxes.least}
        {...(waits ? {} : { max: boxes.fits })}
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
        value={boxes.kwp}
        min={boxes.leastKwp}
        {...(waits ? {} : { max: boxes.fitsKwp })}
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
  );
}

/** The slider: one panel a step; it rests at its start while the layout is worked out. */
function Slide({
  card,
  moves,
  words,
  ticks,
}: {
  card: PanelCardView;
  moves: PanelsMoves;
  words: StudioCanvasWords['panel'];
  ticks: ReturnType<typeof useSliderWords>;
}) {
  const t = useTranslate();
  const waits = card.status !== 'laid';
  return (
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
  );
}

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
  const [row, size] = useOwnSize<HTMLFieldSetElement>();
  const ticks = useSliderWords(card, words, size?.width ?? null);
  const waits = card.status !== 'laid';
  // The boxes come with their numbers, and keep the last ones while another layout is worked out: a box
  // that is typed in keeps the number it came with.
  const [known, setKnown] = useState<PanelCardView | null>(null);
  const laid = waits ? known : card;
  if (laid !== known) setKnown(laid);
  // The box a person asked for; none where the card comes back with its boxes open.
  const [asked, setAsked] = useState<BoxAsked | null>(null);
  const type = (box: BoxAsked['box'], digit: string | null) => {
    setAsked({ box, digit });
    moves.typeHowMany(true);
  };
  const onKeyDown = boxOnDigit(card.typing, (digit) => type('panels', digit));
  const boxes = card.typing ? laid : null;
  return (
    <fieldset ref={row} className="hg-panels-many" aria-label={words.howMany} onKeyDown={onKeyDown}>
      <span className="hg-panels-many-head">
        <span className="hg-panels-line">{words.howMany}</span>
        {boxes !== null ? null : waits ? (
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
      {boxes !== null ? (
        <Boxes {...{ boxes, waits, asked, moves, words }} />
      ) : (
        <Slide {...{ card, moves, words, ticks }} />
      )}
    </fieldset>
  );
}
