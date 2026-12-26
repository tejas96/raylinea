'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  type SteelBracesWay,
  type SteelLengthView,
  type SteelRowHeldView,
  type SteelRowNumbersView,
  type SteelRowSheetView,
  steelLengthTypingOf,
} from '@raylinea/data/react';
import { CARD_FRAMES, type SteelRowNumber } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, SegmentedControl, ShellGlyph, Switch, useFormat } from '@raylinea/ui';
import { type Ref, useState } from 'react';
import { StudioSteelNumber } from './StudioSteelNumber';
import { type SheetStudio, StudioSteelSheetFrame } from './StudioSteelSheetFrame';
import { StudioSteelValue } from './StudioSteelValue';
import { holdsWord } from './steel-holds-word';
import { apartSaid } from './steel-marks-say';

const BRACES: readonly SteelBracesWay[] = ['none', 'rule', 'every'];

/** A number the person set that waits on the question a row with legs placed by hand asks. */
interface Asked {
  readonly number: SteelRowNumber;
  readonly metres: number | null;
}

/**
 * The numbers of a row on legs: its legs apart at most, how far its panels pass the last leg, its
 * purlins, its braces and the wind shield at its top edge (on for Indian subsidy jobs), where one fits. A
 * row whose legs were placed by hand asks once before a new spacing: *Space them again* or *Keep my legs*.
 */
function RowNumbers({
  sheet,
  studio,
  words,
}: {
  sheet: SteelRowNumbersView;
  studio: SheetStudio;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const [asked, setAsked] = useState<Asked | null>(null);
  const { moves, gapOff } = studio.steel.hand;
  const own = words.steel.rows.row;
  const { marks } = words.steel;
  const editable = studio.editing.kind === 'editor';
  const set = (number: SteelRowNumber, metres: number | null) => {
    if (sheet.lines) setAsked({ number, metres });
    else moves.rowNumber(number, metres, false);
  };
  // A reader who may only look reads each number and choice as it stands (`E09`).
  const length = (number: SteelRowNumber, value: SteelLengthView, name: TranslatedText) =>
    editable ? (
      <StudioSteelNumber
        name={name}
        length={value}
        units={studio.units}
        typing={steelLengthTypingOf(studio.units)}
        words={{ slideIt: words.slideIt, typeIt: words.typeIt, marks }}
        onSet={(metres) => set(number, metres)}
        onAuto={() => set(number, null)}
      />
    ) : (
      <StudioSteelValue name={name} value={format.steelLength(value.metres, studio.units)} />
    );
  const purlins = sheet.purlins;
  return (
    <>
      {asked === null ? null : (
        <div className="hg-steel-hand-ask" role="alertdialog" aria-label={own.handLegs}>
          <p>{own.handLegs}</p>
          <span className="hg-panels-acts">
            <Button variant="ghost" size="md" onClick={() => setAsked(null)}>
              {own.keep}
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                moves.rowNumber(asked.number, asked.metres, true);
                setAsked(null);
              }}
            >
              {own.again}
            </Button>
          </span>
        </div>
      )}
      {length('span', sheet.span, marks.number('span'))}
      {sheet.apart === null ? null : (
        <p className="hg-steel-hand-line">
          {own.apart(
            sheet.apart.lines,
            apartSaid(sheet.apart, words.steel.marks, (m) => format.steelLength(m, studio.units)),
          )}
        </p>
      )}
      {length('end', sheet.end, own.end)}
      {purlins === null ? null : (
        <div className="hg-steel-hand-row">
          <ShellGlyph name="lines" size="md" tone="current" />
          <span className="hg-steel-hand-row-name">{own.purlins}</span>
          {editable ? (
            <span className="hg-steel-hand-count">
              <IconButton
                label={own.fewer}
                variant="ghost"
                disabled={!purlins.fewer}
                onClick={() => moves.purlins(-1)}
              >
                <ShellGlyph name="minus" size="md" />
              </IconButton>
              <b>{own.purlinsEach(purlins.each)}</b>
              <IconButton
                label={own.more}
                variant="ghost"
                disabled={!purlins.more}
                onClick={() => moves.purlins(1)}
              >
                <ShellGlyph name="plus" size="md" />
              </IconButton>
            </span>
          ) : (
            <b className="hg-steel-hand-count">{own.purlinsEach(purlins.each)}</b>
          )}
        </div>
      )}
      {editable ? (
        <div className="hg-steel-hand-field">
          <span className="hg-steel-hand-row-name">{own.braces}</span>
          <SegmentedControl
            ariaLabel={own.braces}
            value={sheet.braces}
            options={BRACES.map((way) => ({ value: way, label: own.bracesWay[way] }))}
            onChange={(value) => {
              const way = BRACES.find((one) => one === value);
              if (way !== undefined) moves.braces(way);
            }}
          />
        </div>
      ) : (
        <StudioSteelValue name={own.braces} value={own.bracesWay[sheet.braces]} />
      )}
      {sheet.long.rows === 0 ? null : (
        <div className="hg-steel-hand-field">
          <span className="hg-steel-hand-line">
            {[
              own.long(sheet.long.rows),
              ...(gapOff > 0 ? [words.steel.rows.split.off(gapOff)] : []),
            ].join(' ')}
          </span>
          {editable ? (
            <Button variant="secondary" size="md" onClick={() => moves.splitLong(sheet.long.to)}>
              {words.steel.noteSet.split}
            </Button>
          ) : null}
        </div>
      )}
      {sheet.shield === null ? null : (
        <Switch
          checked={sheet.shield}
          label={own.shield}
          description={own.shieldWhy}
          toggleAt="end"
          disabled={!editable}
          onChange={moves.shield}
        />
      )}
    </>
  );
}

/** What holds the row; a rail-less one says how many clamp points, on the ribs or on the seams. */
function heldWord(held: SteelRowHeldView, words: StudioCanvasWords): TranslatedText | null {
  const own = words.steel.rows.row;
  if (held.bracket === null) return holdsWord(held, held.ready, words.steel, held.postsOf);
  return held.bracket.seam ? own.seamClampsEach(held.seamClamps) : own.bracketsEach(held.brackets);
}

/**
 * A row its frame lays by itself — weights, a cable, a kit, short rails, rail-less brackets — has no
 * number to set: it says what holds it, and for brackets what they stand on.
 */
function RowHeld({
  held,
  studio,
  words,
}: {
  held: SteelRowHeldView;
  studio: SheetStudio;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const own = words.steel.rows.row;
  const { bracket } = held;
  const frame = CARD_FRAMES.find((kind) => kind === held.ready);
  const holds = heldWord(held, words);
  const each = bracket === null || bracket.screws === 0 ? null : own.screwsEach(bracket.screws);
  return (
    <>
      {frame === undefined ? null : (
        <p className="hg-steel-hand-line">{words.steel.frame(frame)}</p>
      )}
      {holds === null ? null : <p className="hg-steel-hand-line">{holds}</p>}
      {each === null ? null : <p className="hg-steel-hand-line">{each}</p>}
      {bracket === null || bracket.ribM === null ? null : (
        <StudioSteelValue
          name={bracket.seam ? words.steel.roofs.sheets.seams : words.steel.roofs.sheets.ribs}
          value={format.steelLength(bracket.ribM, studio.units)}
        />
      )}
      {bracket === null || bracket.rangeMm === null ? null : (
        <p className="hg-steel-hand-line">
          {words.steel.roofs.sheets.noRib.range(format.withUnit(bracket.rangeMm, 'mm'))}
        </p>
      )}
      <p className="hg-steel-hand-line">{own.byFrame}</p>
    </>
  );
}

/**
 * A row's sheet, for this row, all rows, or each row picked in All steel: the numbers of a row on legs,
 * or what holds a row its frame lays by itself.
 */
export function StudioSteelSheetRow({
  sheet,
  studio,
  words,
  footRef,
}: {
  sheet: SteelRowSheetView;
  studio: SheetStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const own = words.steel.rows.row;
  const { shows } = sheet;
  return (
    <StudioSteelSheetFrame
      name="row"
      title={sheet.picked === null ? own.title(sheet.name) : own.changes(sheet.picked)}
      sub={sheet.picked === null ? own.panels(sheet.panels) : null}
      scope={sheet.scope}
      {...{ studio, words, footRef }}
    >
      {shows.kind === 'numbers' ? (
        <RowNumbers sheet={shows} studio={studio} words={words} />
      ) : (
        <RowHeld held={shows} studio={studio} words={words} />
      )}
    </StudioSteelSheetFrame>
  );
}
