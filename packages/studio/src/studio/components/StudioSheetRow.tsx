'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SheetRowKey, SteadyStudio } from '@raylinea/data/react';
import type { MeasurementSystem, RoofNumber, RoofNumberShown, SidesOwn } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { NumberHead, StudioSheetNumber } from './StudioSheetNumber';
import { numberShownBy } from './sheet-number-shown';

/** What every row of the sheet reads. */
export interface SheetFacts {
  readonly studio: SteadyStudio;
  readonly units: MeasurementSystem;
  readonly words: StudioCanvasWords;
}

/**
 * One row: its name, its value and, where it waits for a person, its amber dot. A number's slider
 * is always shown, on every screen; another row opens what sets it on a tap, one at a time.
 */
export function SheetRow({
  facts,
  rowKey,
  label,
  value,
  waits = false,
  always = false,
  openValue,
  onOpen,
  children,
}: {
  facts: SheetFacts;
  rowKey: SheetRowKey;
  label: TranslatedText;
  value: ReactNode;
  waits?: boolean;
  /** Its controls show without a tap: a number's slider. */
  always?: boolean;
  /** What the row's line holds where its controls always show: a number's value and its switch. */
  openValue?: ReactNode;
  /** A row that opens another sheet or the picker instead of its own controls. */
  onOpen?: () => void;
  children?: ReactNode;
}) {
  const { studio } = facts;
  const { editable, shown, open, opens } = rowStateOf(facts, rowKey, always, {
    onOpen,
    children,
  });
  return (
    <div className="hg-sheet-row" data-open={open} data-row={rowKey}>
      {opens ? (
        <Pressable
          className="hg-sheet-row-head"
          accessibilityRole="button"
          accessibilityState={onOpen === undefined ? { expanded: open } : {}}
          onPress={onOpen ?? (() => studio.moves.openRow(rowKey))}
        >
          <RowLine label={label} value={value} waits={waits} />
          <span className="hg-sheet-row-chevron" data-open={open || onOpen !== undefined}>
            <ShellGlyph name={onOpen === undefined ? 'chevron-up' : 'chevron-right'} size="sm" />
          </span>
        </Pressable>
      ) : (
        <div className="hg-sheet-row-head">
          <RowLine
            label={label}
            value={shown && openValue !== undefined ? openValue : value}
            waits={waits}
          />
        </div>
      )}
      {editable && open && children !== undefined ? (
        <div className="hg-sheet-row-body">{children}</div>
      ) : null}
    </div>
  );
}

/** Whether a row may be set, shows its controls without a tap, is open, and opens on a tap. */
function rowStateOf(
  { studio }: SheetFacts,
  rowKey: SheetRowKey,
  always: boolean,
  { onOpen, children }: { onOpen: (() => void) | undefined; children: ReactNode },
) {
  const editable = studio.editing.kind === 'editor';
  const shown = editable && always;
  const open = shown || studio.rowOpen === rowKey;
  const opens = editable && !shown && (onOpen !== undefined || children !== undefined);
  return { editable, shown, open, opens };
}

/** A row's name, and its value with its amber dot where it waits for a person. */
function RowLine({
  label,
  value,
  waits,
}: {
  label: TranslatedText;
  value: ReactNode;
  waits: boolean;
}) {
  return (
    <>
      <span className="hg-sheet-row-label">{label}</span>
      <span className="hg-sheet-row-value">
        {waits ? <span className="hg-sheet-dot" aria-hidden="true" /> : null}
        {value}
      </span>
    </>
  );
}

/** Under a number of the roof: the sides that hold another. */
export function SidesOwnLine({
  facts,
  shown,
  own,
}: {
  facts: SheetFacts;
  shown: Pick<RoofNumberShown, 'key' | 'unit'>;
  own: SidesOwn | undefined;
}) {
  const text = numberShownBy(useFormat(), facts.units);
  if (own === undefined) return null;
  const value = own.only === null ? null : text({ unit: shown.unit, value: own.only.value });
  return <p className="hg-sheet-line">{facts.words.sidesOwn(shown.key, own, value)}</p>;
}

/**
 * A number's row: its slider (or box) and its reset, set on the roof or, on a side, the side. A guess that
 * waits (`asksRight`) takes one tap where it is right as it stands: it is then a person's.
 */
export function NumberRow({
  facts,
  shown,
  label,
  onSide = false,
  onFace = false,
  waits = false,
  asksRight = false,
  own,
}: {
  facts: SheetFacts;
  shown: RoofNumberShown;
  label: TranslatedText;
  onSide?: boolean;
  /** A face drawn by hand's own slope: its reset goes back to the roof's. */
  onFace?: boolean;
  waits?: boolean;
  asksRight?: boolean;
  /** The sides that hold another number than this, the roof's. */
  own?: SidesOwn | undefined;
}) {
  const { studio, units, words } = facts;
  const { moves } = studio;
  const text = numberShownBy(useFormat(), units);
  const key: RoofNumber = shown.key;
  return (
    <SheetRow
      facts={facts}
      rowKey={key}
      label={label}
      value={text(shown)}
      waits={waits}
      always
      openValue={
        <NumberHead
          value={text(shown)}
          name={label}
          numberKey={key}
          outside={shown.outside}
          studio={studio}
          words={words}
        />
      }
    >
      <StudioSheetNumber
        shown={shown}
        name={label}
        studio={studio}
        units={units}
        words={words}
        onSide={onSide}
        onFace={onFace}
        onSlide={(value) => moves.slideNumber(key, value)}
        onKeep={moves.keepNumber}
        onSet={(value) => moves.setNumber(key, value)}
        onReset={() => moves.resetNumber(key)}
      />
      {shown.builtAs === undefined ? null : (
        <p className="hg-sheet-line" data-waits="true">
          {words.builtAs(text({ unit: shown.unit, value: shown.builtAs }))}
        </p>
      )}
      <SidesOwnLine facts={facts} shown={shown} own={own} />
      {asksRight ? (
        <span className="hg-sheet-right">
          <Button
            variant="secondary"
            size="md"
            icon={<ShellGlyph name="check" size="sm" />}
            onClick={() => moves.setNumber(key, shown.value)}
          >
            {words.numberRight(text(shown))}
          </Button>
        </span>
      ) : null}
    </SheetRow>
  );
}
