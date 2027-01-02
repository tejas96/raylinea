import type { TranslatedText } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { type KeyboardEvent, useEffect, useRef } from 'react';
import { useFocusRequest } from '../../primitives/use-focus-request';
import { Button } from '../../shadcn/button';
import { cn } from '../../shadcn/cn';
import { InputAddon, InputBox, InputControl } from '../../shadcn/input';
import { stepNames } from '../../utils/step-names';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../LanguageProvider/use-format';
import type { NumberDraftState } from './NumberField.state';
import type { NumberFieldProps } from './NumberField.types';

/** Enter commits, Escape cancels, and the arrows nudge only where a nudge is the grammar. */
function onNumberKey(
  e: KeyboardEvent<HTMLInputElement>,
  draft: NumberDraftState,
  steppers: boolean,
) {
  if (e.key === 'Enter') {
    // In a form, Enter would send the form.
    if (e.currentTarget.form !== null) e.preventDefault();
    draft.commit();
    return;
  }
  if (e.key === 'Escape') {
    draft.cancel();
    e.currentTarget.blur();
    return;
  }
  if (!steppers) return;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    draft.nudge(e.key === 'ArrowUp' ? 1 : -1);
  }
}

interface NumberFieldBoxProps
  extends Pick<NumberFieldProps, 'label' | 'ariaLabel' | 'unit' | 'focusRequest'>,
    Required<Pick<NumberFieldProps, 'steppers' | 'density' | 'disabled' | 'currency'>> {
  id: string;
  draft: NumberDraftState;
  /** It takes a figure below zero: an iPhone's decimal keys have no minus. */
  signed: boolean;
  /** A refusal or an error rings the box. */
  danger: boolean;
  describedBy?: string;
}

/** The control itself: the − and the +, the figure, and its unit or its currency. */
export function NumberFieldBox({
  id,
  draft,
  steppers,
  density,
  disabled,
  signed,
  danger,
  label,
  ariaLabel,
  unit,
  currency,
  describedBy,
  focusRequest,
}: NumberFieldBoxProps) {
  const control = useRef<HTMLInputElement>(null);
  useFocusRequest(control, focusRequest);
  const { startedTyped } = draft;
  useEffect(() => {
    if (focusRequest !== undefined && focusRequest !== 0 && !startedTyped)
      control.current?.select();
  }, [focusRequest, startedTyped]);
  const names = stepNames(useT(), label ?? ariaLabel);
  return (
    <InputBox
      focused={draft.focus}
      tone={danger ? 'error' : 'none'}
      disabled={disabled}
      density={density}
      // The − and the + reach the box's own edges.
      className={cn(steppers && 'gap-0 px-0')}
    >
      {steppers ? (
        <NudgeButton
          glyph="minus"
          label={names.less}
          disabled={disabled}
          onPress={() => draft.nudge(-1)}
        />
      ) : null}
      {currency ? <CurrencyMark side="before" /> : null}
      <InputControl
        ref={control}
        id={id}
        dir="ltr"
        className={cn(steppers && 'text-center rtl:text-center')}
        inputMode={signed ? 'text' : 'decimal'}
        value={draft.draft}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-invalid={danger ? true : undefined}
        aria-describedby={describedBy}
        onChange={(e) => draft.setDraft(e.target.value)}
        onFocus={draft.onFocus}
        onBlur={draft.onBlur}
        onKeyDown={(e) => onNumberKey(e, draft, steppers)}
      />
      {currency ? <CurrencyMark side="after" /> : null}
      {unit !== undefined && !currency ? <InputAddon>{unit}</InputAddon> : null}
      {steppers ? (
        <NudgeButton
          glyph="plus"
          label={names.more}
          disabled={disabled}
          onPress={() => draft.nudge(1)}
        />
      ) : null}
    </InputBox>
  );
}

function NudgeButton({
  glyph,
  label,
  disabled,
  onPress,
}: {
  glyph: 'minus' | 'plus';
  label: TranslatedText;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-auto self-stretch"
      aria-label={label}
      disabled={disabled}
      onClick={onPress}
    >
      <ShellGlyph name={glyph} size="sm" tone="current" />
    </Button>
  );
}

/**
 * Money's mark: the market's currency symbol, always shown, on the side the market writes it, with a
 * hairline between it and the amount. The field's name says what it holds, so a reader skips the mark.
 */
function CurrencyMark({ side }: { side: 'before' | 'after' }) {
  const { currencySymbol, symbolPosition } = useFormat();
  if (symbolPosition !== side) return null;
  return (
    <InputAddon
      className={cn(
        'border-0 border-solid border-border',
        side === 'before' ? 'me-1 border-e pe-3' : 'ms-1 border-s ps-3',
      )}
      aria-hidden="true"
    >
      {currencySymbol}
    </InputAddon>
  );
}
