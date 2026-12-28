'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { PanelCard } from '@raylinea/data/react';
import {
  type MeasurementSystem,
  MM_PER_M,
  PANEL_NUMBER_ENDS,
  PANEL_NUMBERS,
  type PanelNumber,
} from '@raylinea/domain';
import { numberFieldWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, IconButton, NumberField, ShellGlyph, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { typedRefused, useDoneKeeps } from '../hooks/use-done-keeps';
import { panelName } from './panel-name';
import { StudioPanelArt } from './StudioPanelArt';
import { type PickerFacts, PickerUnsized, PickerUse } from './StudioPanelUse';

type PickedFacts = PickerFacts & {
  readonly picked: PanelCard;
  readonly close: TranslatedText;
};

/** The panel's height on its numbers' page, in CSS pixels. */
const ART_PX = 120;
/** A number's unit on a datasheet; a length is drawn beside the panel, and a warranty has words. */
const UNIT: Readonly<Partial<Record<PanelNumber, string>>> = {
  watt: 'W',
  lengthMm: 'mm',
  widthMm: 'mm',
  vocV: 'V',
  vmpV: 'V',
  iscA: 'A',
  impA: 'A',
  tempCoeffVocPct: '%',
  tempCoeffPmaxPct: '%',
  weightKg: 'kg',
  firstYearFallPct: '%',
  yearlyFallPct: '%',
};
/** The numbers drawn as the panel's own shape and title, so the list does not say them again. */
const DRAWN: ReadonlySet<PanelNumber> = new Set(['watt', 'lengthMm', 'widthMm']);

/** The page's head: ‹ back to the shelf, the panel's name, ×. */
function NumbersHead({ picked, moves, words, close }: PickedFacts) {
  const format = useFormat();
  return (
    <div className="hg-panels-head">
      <IconButton label={words.back} variant="ghost" onClick={() => moves.pickerPage('shelf')}>
        <ShellGlyph name="chevron-left" size="md" />
      </IconButton>
      <span className="hg-panels-names">
        <span className="hg-panels-title" tabIndex={-1}>
          {panelName(format, picked.brand, picked.spec.watt)}
        </span>
        <span className="hg-panels-line">{picked.model}</span>
      </span>
      <IconButton label={close} variant="ghost" onClick={moves.close}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </div>
  );
}

function FactLine({ name, children }: { name: TranslatedText; children: ReactNode }) {
  return (
    <div className="hg-panel-fact">
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * One panel's datasheet: its shape with its size, and every number. One the
 * datasheet lacks says so, and a person may fill it in, for this design alone.
 */
export function StudioPanelNumbers(facts: PickedFacts) {
  const { picked, picker, moves, words, phone } = facts;
  const format = useFormat();
  const { spec } = picked;
  const written = (fact: PanelNumber, value: number): string => {
    if (fact === 'warrantyYears') return words.years(value);
    const { decimals } = PANEL_NUMBER_ENDS[fact];
    const least = fact === 'iscA' || fact === 'impA' ? decimals : undefined;
    return format.withUnit(value, UNIT[fact] ?? '', {
      ...(least === undefined ? {} : { minimumFractionDigits: least }),
      maximumFractionDigits: decimals,
    });
  };
  return (
    <>
      <NumbersHead {...facts} />
      <div className="hg-panel-detail">
        <PanelMeasured spec={spec} units={facts.units} />
        <dl className="hg-panel-facts">
          {PANEL_NUMBERS.filter((fact) => !DRAWN.has(fact) || spec[fact] === null).map((fact) => {
            const value = spec[fact] ?? null;
            return (
              <FactLine key={fact} name={words.number(fact)}>
                {value === null ? (
                  <span className="hg-panel-missing">{words.missing}</span>
                ) : (
                  written(fact, value)
                )}
              </FactLine>
            );
          })}
          {picked.price === null ? null : (
            <FactLine name={words.price}>{format.money(picked.price.amount)}</FactLine>
          )}
        </dl>
      </div>
      <PickerUnsized {...facts} />
      <div className="hg-panels-foot">
        {picker.missing.length + picker.filled.length === 0 ? null : (
          <Button
            variant="ghost"
            size="md"
            icon={<ShellGlyph name="pencil" size="sm" />}
            onClick={() => moves.pickerPage('fill')}
          >
            {words.fillMissing(picker.missing.length, phone || picker.missing.length === 0)}
          </Button>
        )}
        <span className="hg-panels-acts">
          <PickerUse {...facts} />
        </span>
      </div>
    </>
  );
}

/** The panel drawn to its shape, its length beside it and its width under it. */
function PanelMeasured({ spec, units }: { spec: PanelCard['spec']; units: MeasurementSystem }) {
  const format = useFormat();
  const side = (mm: number | null) =>
    mm === null ? '' : format.roofLength(mm / MM_PER_M, units, false);
  return (
    <div className="hg-panel-measured">
      <StudioPanelArt spec={spec} tall={ART_PX} longestMm={spec.lengthMm ?? 0} />
      <span>{side(spec.lengthMm)}</span>
      <span>{side(spec.widthMm)}</span>
    </div>
  );
}

/**
 * The numbers the datasheet lacks, to type from it: each a box with its unit, kept on this design's
 * own copy of the panel and never on the catalog. One no panel has is refused, and *Done* waits for it.
 */
export function StudioPanelFill(facts: PickedFacts) {
  const { picked, picker, moves, words } = facts;
  const t = useTranslate();
  const done = useDoneKeeps(() => moves.pickerPage('numbers'));
  const asked = PANEL_NUMBERS.filter(
    (fact) => picker.missing.includes(fact) || picker.filled.includes(fact),
  );
  return (
    <>
      <NumbersHead {...facts} />
      <div className="hg-panel-fill">
        {asked.map((fact) => {
          const { min, max, decimals } = PANEL_NUMBER_ENDS[fact];
          const value = picked.spec[fact] ?? null;
          const unit = UNIT[fact];
          return (
            <NumberField
              key={fact}
              label={words.number(fact)}
              {...(value === null ? {} : { value })}
              min={min}
              max={max}
              step={10 ** -decimals}
              precision={decimals}
              {...(unit === undefined ? {} : { unit })}
              density="functional"
              steppers={false}
              outOfRange="refuse"
              readAs={(typed) => picker.meant(fact, typed)}
              onRefused={typedRefused}
              words={numberFieldWords(t)}
              onCommit={(typed) => moves.fillFact(fact, typed)}
              onClear={() => moves.fillFact(fact, null)}
            />
          );
        })}
      </div>
      <div className="hg-panels-foot">
        <span className="hg-panels-acts">
          <Button variant="primary" size="md" onClick={done}>
            {words.filledDone}
          </Button>
        </span>
      </div>
    </>
  );
}
