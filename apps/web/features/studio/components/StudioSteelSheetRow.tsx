'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  type SteelBracesWay,
  type SteelLengthView,
  type SteelRowSheetView,
  steelLengthTypingOf,
} from '@raylinea/data/react';
import type { SteelRowNumber } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, SegmentedControl, ShellGlyph, Switch, useFormat } from '@raylinea/ui';
import { type Ref, useState } from 'react';
import { StudioSteelNumber } from './StudioSteelNumber';
import { type SheetStudio, StudioSteelSheetFrame } from './StudioSteelSheetFrame';
import { StudioSteelValue } from './StudioSteelValue';

const BRACES: readonly SteelBracesWay[] = ['none', 'rule', 'every'];

/** A number the person set that waits on the question a row with legs placed by hand asks. */
interface Asked {
  readonly number: SteelRowNumber;
  readonly metres: number | null;
}

/**
 * A row's sheet (`T-M05-005`, `M09`, `E12`): its legs apart at most, how far its bars pass the last
 * leg, its purlins, its braces and the wind shield at its top edge (on for Indian subsidy jobs); for
 * this row, all rows, or each row picked in All steel. A row whose legs were placed by hand asks once
 * before a new spacing: *Space them again* or *Keep my legs*.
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
  const format = useFormat();
  const [asked, setAsked] = useState<Asked | null>(null);
  const { moves } = studio.steel.hand;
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
  const title = sheet.picked === null ? own.title(sheet.name) : own.picked(sheet.picked);
  const purlins = sheet.purlins;
  return (
    <StudioSteelSheetFrame
      name="row"
      title={title}
      sub={sheet.picked === null ? own.panels(sheet.panels) : null}
      scope={sheet.scope}
      {...{ studio, words, footRef }}
    >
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
          {own.apart(sheet.apart.pairs, format.steelLength(sheet.apart.apartM, studio.units))}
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
      <Switch
        checked={sheet.shield}
        label={own.shield}
        description={own.shieldWhy}
        toggleAt="end"
        disabled={!editable}
        onChange={moves.shield}
      />
    </StudioSteelSheetFrame>
  );
}
