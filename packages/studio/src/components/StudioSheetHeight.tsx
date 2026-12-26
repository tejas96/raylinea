'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { StudioScreen } from '@raylinea/data/react';
import type { RoofSheetRows, RoofSheetView } from '@raylinea/domain';
import { sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, ShellGlyph, Slider, useFormat } from '@raylinea/ui';
import { roofWordsShown } from './roof-words-shown';
import { StudioEntryBoxes } from './StudioEntryBoxes';
import { NumberHead } from './StudioSheetNumber';
import { type SheetFacts, SheetRow } from './StudioSheetRow';
import { boxOnDigit } from './slider-digit';

/** How the height's boxes open: turned to typing here they take the focus, and by a digit they keep it. */
function startOf({ numberStarted }: SheetFacts['studio'], roof: number) {
  const started = numberStarted?.key === 'height' ? numberStarted : null;
  return { focusRequest: started === null ? 0 : roof + 1, started: started?.digit != null };
}

/** The height: the slider marked with the floors, − and + a floor each; a box to type it. */
export function HeightRow({
  facts,
  rows,
  sheet,
  entry,
  reset,
}: {
  facts: SheetFacts;
  rows: RoofSheetRows;
  sheet: RoofSheetView;
  /** The height as typed in its box. */
  entry: StudioScreen['heightEntry'];
  /**
   * In LiDAR the row's way back hands the place and the height to the system: "Back to automatic",
   * shown while either is the person's. Elsewhere the row's own: back to the system's height.
   *
   * LiDAR's sheet stands on the foot and grows up, so its way back comes in ABOVE the slider: under
   * it, the row would push −, the slider and + up from under the finger, and the next press at the
   * same place would do nothing.
   */
  reset?: { readonly shown: boolean; readonly label: TranslatedText; readonly onPress: () => void };
}) {
  const { studio, units, words } = facts;
  const t = useTranslate();
  const format = useFormat();
  const { moves } = studio;
  const label = words.rowHeight(rows.height.from);
  const metres = sheet.height.metres;
  const typing = studio.numberEntry === 'box' || sheet.outside;
  const height = format.roofHeight(metres, units);
  const on = rows.height.floor;
  const value = on === null ? height : words.heightOnFloor(height, words.floor(on.floor));
  const head = (
    <NumberHead
      value={value}
      name={label}
      numberKey="height"
      outside={sheet.outside}
      studio={studio}
      words={words}
    />
  );
  // A digit typed on the slider opens the box holding it (G027), and the focus goes to it.
  const onKeyDown = boxOnDigit(typing, (digit) => {
    moves.chooseNumberEntry('box');
    moves.startNumber('height', digit);
    moves.typeHeight({ main: digit, inches: '', measured: false });
  });
  // The read in doubt — unclear, or off the building — leaves the height to check.
  const fitLine = studio.site.fitOf(sheet.roof, metres)?.line;
  const back =
    (reset?.shown ?? sheet.height.setBy === 'person') ? (
      <span className="hg-sheet-reset">
        <Button variant="ghost" size="md" onClick={reset?.onPress ?? moves.resetHeight}>
          {reset?.label ?? words.reset(format.roofHeight(sheet.systemMetres, units))}
        </Button>
      </span>
    ) : null;
  return (
    <SheetRow
      facts={facts}
      rowKey="height"
      label={label}
      value={value}
      waits={fitLine === 'unclear' || fitLine === 'off'}
      always
      openValue={head}
    >
      <fieldset className="hg-sheet-number" aria-label={label} onKeyDown={onKeyDown}>
        {reset === undefined ? null : back}
        {typing && entry !== null ? (
          // biome-ignore lint/a11y/noStaticElementInteractions: the boxes' own Enter and Esc, told here once
          <div
            onKeyDown={(event) => {
              if (event.key === 'Enter') moves.keepHeight();
              // Esc takes the typing back first; with nothing typed it is the sheet's.
              if (event.key === 'Escape' && moves.dropHeight()) event.preventDefault();
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) moves.keepHeight();
            }}
          >
            <StudioEntryBoxes
              entry={entry}
              units={units}
              label={label}
              {...startOf(studio, sheet.roof)}
              onEntry={moves.typeHeight}
              words={words}
            />
          </div>
        ) : (
          <Slider
            value={metres}
            min={sheet.slide.min}
            max={sheet.slide.max}
            step={sheet.slide.step}
            mark={sheet.systemMetres}
            // Each floor is a mark on the track; the value line above names the floor (owner).
            ticks={rows.height.ticks.map((tick) => ({ value: tick.metres }))}
            label={label}
            labelSpokenOnly
            format={(at) => format.roofHeight(at, units)}
            words={sliderWords(t)}
            onInput={moves.slideHeight}
            // Kept as each slide ends: one the system took back holds its start again, which keeps
            // nothing and lets the height in hand go.
            onEnd={() => moves.keepHeight()}
          />
        )}
        {studio.heightRefusal === null ? null : (
          <span className="hg-roof-sheet-refused" role="alert">
            <ShellGlyph name="alert-circle" size="sm" />
            {words.heightRefusal(
              studio.heightRefusal,
              roofWordsShown(format, units, studio.startHeightM, studio.roofNames).heightOf,
            )}
          </span>
        )}
        {reset === undefined ? back : null}
      </fieldset>
    </SheetRow>
  );
}
