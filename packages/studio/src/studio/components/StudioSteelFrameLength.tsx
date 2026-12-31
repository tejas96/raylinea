'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { steelLengthTypingOf } from '@raylinea/data/react';
import type { MeasurementSystem, SteelRange } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Input, useFormat } from '@raylinea/ui';
import { useRef, useState } from 'react';
import { lengthInside } from './StudioSteelLengthBox';

/**
 * A signed length of a company frame, typed as every length of the steel is: in
 * metres, or in feet and inches (`6 9`, `6'9`, `6′ 9″`) when feet are on. It is set as it is typed, so a
 * tap on *Keep it* never meets a length still waiting for the field to be left; leaving the field writes
 * it back in the steel's own form. One past the range says the range; no length is set while it stands,
 * and the form is told, so it is never kept as if the field were empty.
 */
export function FrameLengthInput({
  label,
  metres,
  range,
  units,
  words,
  onSet,
  onWrong,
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
  onWrong: (wrong: boolean) => void;
}) {
  const format = useFormat();
  const typing = steelLengthTypingOf(units);
  const [draft, setDraft] = useState<string | null>(null);
  const read = (text: string) => lengthInside(typing.read(text), range, typing);
  const wrong = draft !== null && draft.trim() !== '' && read(draft) === null;
  // The length as it stood before this typing: a text refused has cleared it, and Esc puts it back.
  const before = useRef<number | null>(null);
  return (
    <fieldset
      className="hg-steel-frame-length"
      onBlur={() => {
        if (!wrong) setDraft(null);
      }}
      // Esc takes the typing back, one out of range too, with the length that stood there before it, and
      // keeps the form open: the field has had it.
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || draft === null) return;
        event.preventDefault();
        setDraft(null);
        onSet(before.current);
        onWrong(false);
      }}
    >
      <Input
        label={label}
        type={typing.feet ? 'text' : 'decimal'}
        density="functional"
        value={draft ?? (metres === undefined ? '' : typing.text(metres))}
        onChange={(text) => {
          if (draft === null) before.current = metres ?? null;
          const length = text.trim() === '' ? null : read(text);
          setDraft(text);
          onSet(length);
          onWrong(length === null && text.trim() !== '');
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
