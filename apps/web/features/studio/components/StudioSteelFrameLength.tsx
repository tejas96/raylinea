'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { steelLengthTypingOf } from '@raylinea/data/react';
import type { MeasurementSystem, SteelRange } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Input, useFormat } from '@raylinea/ui';
import { useState } from 'react';

/**
 * A signed length of a company frame (`T-M05-005`, `E21`), typed as every length of the steel is: in
 * metres, or in feet and inches (`6 9`, `6'9`, `6′ 9″`) when feet are on. It is set as it is typed, so a
 * tap on *Keep it* never meets a length still waiting for the field to be left; leaving the field writes
 * it back in the steel's own form. One past the range says the range, and stands unsaved.
 */
export function FrameLengthInput({
  label,
  metres,
  range,
  units,
  words,
  onSet,
}: {
  label: TranslatedText;
  /** The length as signed; `undefined`: none named. */
  metres: number | undefined;
  /** What the field takes, m. */
  range: SteelRange;
  units: MeasurementSystem;
  words: StudioCanvasWords;
  /** `null` clears it: its source names none. */
  onSet: (metres: number | null) => void;
}) {
  const format = useFormat();
  const typing = steelLengthTypingOf(units);
  const [draft, setDraft] = useState<string | null>(null);
  const inRange = (value: number | null): value is number =>
    value !== null && value >= range.min && value <= range.max;
  const typed = draft === null || draft.trim() === '' ? null : typing.read(draft);
  const wrong = draft !== null && draft.trim() !== '' && !inRange(typed);
  return (
    <fieldset
      className="hg-steel-frame-length"
      onBlur={() => {
        if (!wrong) setDraft(null);
      }}
      // Esc takes the typing back, a length out of range too, and keeps the form open: the field has had
      // it. The form puts back a length set as it was typed.
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || draft === null) return;
        event.preventDefault();
        setDraft(null);
      }}
    >
      <Input
        label={label}
        type={typing.feet ? 'text' : 'decimal'}
        density="functional"
        value={draft ?? (metres === undefined ? '' : typing.text(metres))}
        onChange={(text) => {
          setDraft(text);
          if (text.trim() === '') onSet(null);
          else {
            const read = typing.read(text);
            if (inRange(read)) onSet(read);
          }
        }}
        {...(typing.feet ? {} : { trailing: <span className="hg-steel-number-unit">m</span> })}
        {...(wrong && {
          error: words.steel.marks.notLength(
            format.steelLength(range.min, units),
            format.steelLength(range.max, units),
          ),
        })}
      />
    </fieldset>
  );
}
