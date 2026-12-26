'use client';
import { enterSetsLength, type SteadyStudio } from '@raylinea/data/react';
import type { MeasurementSystem, RoofStepState } from '@raylinea/domain';
import { type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import {
  Button,
  IconButton,
  ShellGlyph,
  Slider,
  Switch,
  useDesktopShell,
  useFormat,
} from '@raylinea/ui';
import { type KeyboardEvent, useState } from 'react';
import { keyFieldOf } from '../hooks/key-field';
import { StudioEntryBoxes } from './StudioEntryBoxes';
import { digitOnSlider } from './slider-digit';

type Sizing = Extract<RoofStepState, { kind: 'sizing' }>;

/** Each edge opened, and each switch to the box, gives the box a new focus number. */
const FOCUS_PER_ROOF = 1_000;

/**
 * The length field: opened by a tap on a length, at the top. A slider first —
 * no keyboard comes up — with − and + either side and the picture's length marked on its track;
 * a small switch beside the value turns it into a box to type, and the pick follows the person to
 * every device. On a desktop a digit typed while the slider has focus switches to the box by
 * itself. Set or Enter keeps the length as one change; × or Esc puts the old one back. A length that
 * changes another set one names it, and Set says it is for both. A value far off the picture asks
 * once, here, before it is used.
 */
export function StudioLengthBox({
  sizing,
  studio,
  units,
  words,
}: {
  sizing: Sizing;
  studio: SteadyStudio;
  units: MeasurementSystem;
  words: StudioCanvasWords;
}) {
  const t = useTranslate();
  const format = useFormat();
  const desktop = useDesktopShell() === true;
  const { moves, lengthBox, numberEntry } = studio;
  const { entry } = sizing;
  // The edge whose box a digit on its slider opened: the digit stands in it.
  const [started, setStarted] = useState<number | null>(null);
  if (lengthBox === null) return null;
  const { traced, typed, alsoM, across, slide } = lengthBox;
  const label = across ? words.acrossLabel : words.lengthLabel;
  const title = across ? words.acrossTitle : words.lengthTitle;
  const metres = typed ?? traced;
  // A length outside the slider's ends is typed: the slider would cut it to an end, so its switch
  // rests until the length is back between them.
  const outside = metres < slide.min || metres > slide.max;
  const typing = numberEntry === 'box' || outside;
  const refused = studio.bar?.kind === 'roofs' && studio.bar.live !== null;
  // Each edge opened lands focus in the card, so a digit typed goes to the length: the box takes
  // it, or on a desktop the slider (its keys and a digit answer there). A phone's slider is not
  // focused: the card opens over the map and nothing moves.
  const focusRequest = sizing.roof * FOCUS_PER_ROOF + sizing.edge + 1;
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    // Enter on × or a switch is that button's own.
    if (event.key === 'Enter' && enterSetsLength(keyFieldOf(event.target))) {
      event.preventDefault();
      moves.setLength();
      return;
    }
    // A digit typed on the slider: the person wants to type. The box opens with that digit.
    const digit = digitOnSlider(event);
    if (!typing && digit !== null) {
      event.preventDefault();
      setStarted(focusRequest);
      moves.chooseNumberEntry('box');
      moves.typeLength({ ...entry, main: digit, inches: '' });
    }
  };
  return (
    <form
      className="hg-studio-glass hg-length-box"
      aria-label={label}
      onSubmit={(event) => event.preventDefault()}
      onKeyDown={onKeyDown}
    >
      <div className="hg-length-box-head">
        <span className="hg-length-box-title">
          <span className="hg-length-box-label">{title}</span>
          <span className="hg-length-box-value">{format.roofLength(metres, units, false)}</span>
        </span>
        <IconButton
          label={typing ? words.slideLength : words.typeLength}
          variant="ghost"
          pressed={typing}
          disabled={outside}
          onClick={() => {
            setStarted(null);
            moves.chooseNumberEntry(typing ? 'slider' : 'box');
          }}
        >
          <ShellGlyph name="keyboard" size="md" />
        </IconButton>
        <IconButton label={words.closeLength} variant="ghost" onClick={moves.cancel}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      {typing ? (
        <StudioEntryBoxes
          entry={entry}
          units={units}
          label={label}
          focusRequest={focusRequest}
          started={started === focusRequest}
          onEntry={moves.typeLength}
          words={words}
        />
      ) : (
        <Slider
          value={metres}
          min={slide.min}
          max={slide.max}
          step={slide.step}
          mark={slide.mark}
          label={title}
          labelSpokenOnly
          focusRequest={desktop ? focusRequest : undefined}
          format={(value) => format.roofLength(value, units, false)}
          words={sliderWords(t)}
          // Input alone: a commit on a thumb touched and let go would round the picture's exact
          // length to the step and move the edge.
          onInput={moves.slideLength}
        />
      )}
      <div className="hg-length-box-row">
        <span className="hg-length-box-switch">
          <Switch
            label={words.measuredOnSite}
            checked={entry.measured}
            toggleAt="start"
            onChange={(measured) => moves.typeLength({ ...entry, measured })}
          />
        </span>
        <Button
          // While the box asks, its answer is the one main button.
          variant={sizing.asking ? 'secondary' : 'primary'}
          size="md"
          onClick={moves.setLength}
          disabled={refused || typed === null}
          icon={<ShellGlyph name="check" size="sm" />}
        >
          {alsoM === null ? words.setLength : words.setBothLengths}
        </Button>
      </div>
      <LengthSays {...{ sizing, lengthBox, moves, units, words, typing }} />
    </form>
  );
}

/** The line under the length: what Set changes beside this side, the question it asks, or a hint. */
function LengthSays({
  sizing,
  lengthBox,
  moves,
  units,
  words,
  typing,
}: {
  sizing: Sizing;
  lengthBox: NonNullable<SteadyStudio['lengthBox']>;
  moves: SteadyStudio['moves'];
  units: MeasurementSystem;
  words: StudioCanvasWords;
  typing: boolean;
}) {
  const format = useFormat();
  const { traced, typed, first, alsoM, across, slide } = lengthBox;
  if (sizing.asking && typed !== null) {
    return (
      <div className="hg-length-box-ask" role="alert">
        <span className="hg-length-box-ask-words">
          <ShellGlyph name="alert-circle" size="sm" />
          <span>
            {words.lengthAsk(
              // "About" is the sentence's own word: the length drops its "~".
              format.roofLength(traced, units, true).replace(/^~/, ''),
              format.roofLength(typed, units, false),
            )}
          </span>
        </span>
        <span className="hg-length-box-ask-acts">
          <Button variant="secondary" size="sm" onClick={() => moves.confirmLength(false)}>
            {words.lengthChange}
          </Button>
          <Button variant="primary" size="sm" onClick={() => moves.confirmLength(true)}>
            {words.lengthUse(format.roofLength(typed, units, false))}
          </Button>
        </span>
      </div>
    );
  }
  if (alsoM !== null) {
    return (
      <div className="hg-length-box-ask" role="status">
        <span className="hg-length-box-ask-words">
          <ShellGlyph name="alert-circle" size="sm" />
          <span>{words.lengthAlso(format.roofLength(alsoM, units, false))}</span>
        </span>
      </div>
    );
  }
  return (
    <span className="hg-length-box-hint">
      {words.lengthHint(first, typing ? null : format.fineLength(slide.step, units), across)}
    </span>
  );
}
