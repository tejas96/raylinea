'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { LengthEntry, MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Input } from '@raylinea/ui';

/**
 * The boxes a length or a height is typed in (*Values*): metres, or feet and inches,
 * as the board draws them. One part for the length field, the size card and the roof's sheet. A box
 * keeps what is typed, so a number the reader refuses ("10.001e3400") reaches it and is refused with its
 * reason. It opens with its number picked, so what is typed takes its place.
 */
export function StudioEntryBoxes({
  entry,
  units,
  label,
  focusRequest,
  started = false,
  onEntry,
  words,
}: {
  entry: LengthEntry;
  units: MeasurementSystem;
  /** The box's spoken name in metres; in feet it is "Feet". */
  label: TranslatedText;
  /** Each new number lands focus in the first box. */
  focusRequest: number;
  /** It opened on a digit typed on its slider: that digit stands, and the next goes on after it. */
  started?: boolean;
  onEntry: (entry: LengthEntry) => void;
  words: StudioCanvasWords;
}) {
  const feet = units === 'imperial';
  return (
    <div className="hg-length-box-row">
      <span className="hg-length-box-well">
        <Input
          label={feet ? words.lengthFeet : label}
          labelSpokenOnly
          type="decimal"
          mono
          density="functional"
          value={entry.main}
          focusRequest={focusRequest}
          selectOnFocus={!started}
          onChange={(main) => onEntry({ ...entry, main })}
          trailing={feet ? words.unitFeet : words.unitMetres}
        />
      </span>
      {feet ? (
        <span className="hg-length-box-well" data-short="true">
          <Input
            label={words.lengthInches}
            labelSpokenOnly
            type="decimal"
            mono
            density="functional"
            value={entry.inches}
            selectOnFocus
            onChange={(inches) => onEntry({ ...entry, inches })}
            trailing={words.unitInches}
          />
        </span>
      ) : null}
    </div>
  );
}
