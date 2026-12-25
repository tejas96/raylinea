import type { TranslatedText } from '@raylinea/contracts';
import { type KeyboardEvent, useEffect, useRef } from 'react';
import { fieldBox } from '../../primitives/FieldBox';
import { Pressable } from '../../primitives/Pressable';
import { useFocusRequest } from '../../primitives/use-focus-request';
import type { ShellGlyphName } from '../AppShell/AppShell.types';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../MarketProvider/market-context';
import { EMPTY_PLAIN_FIGURE } from './NumberField.logic';
import type { NumberDraftState } from './NumberField.state';
import type { NumberFieldWords } from './NumberField.types';

function StepIcon({ glyph }: { glyph: ShellGlyphName }) {
  return <ShellGlyph name={glyph} size="sm" tone="current" />;
}

/** Enter commits, Escape cancels, and the arrows nudge only where a nudge is the grammar. */
function onNumberKey(
  e: KeyboardEvent<HTMLInputElement>,
  draft: NumberDraftState,
  steppers: boolean,
) {
  if (e.key === 'Enter') {
    e.preventDefault();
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

export interface NumberFieldBoxProps {
  id: string;
  draft: NumberDraftState;
  steppers: boolean;
  density: 'expressive' | 'functional';
  /** `NumberFieldProps.hero`. */
  hero: boolean;
  /** `NumberFieldProps.plain`. */
  plain: boolean;
  disabled: boolean;
  /** It takes a figure below zero: an iPhone's decimal keys have no minus. */
  signed: boolean;
  /** Refusal or error — the inset danger ring, which the focus ring is drawn ON TOP of. */
  danger: boolean;
  label?: TranslatedText;
  /** The input's own name — set only when no `label` names it (`NumberFieldProps.ariaLabel`). */
  ariaLabel?: TranslatedText;
  unit?: string;
  currency: boolean;
  describedBy?: string;
  /** `NumberFieldProps.focusRequest`. */
  focusRequest?: number;
  words: Pick<NumberFieldWords, 'decrease' | 'increase'>;
}

/** The control itself: the two nudge targets, the figure, and the unit suffix. */
export function NumberFieldBox({
  id,
  draft,
  steppers,
  density,
  hero,
  plain,
  disabled,
  signed,
  danger,
  label,
  ariaLabel,
  unit,
  currency,
  describedBy,
  focusRequest,
  words,
}: NumberFieldBoxProps) {
  const control = useRef<HTMLInputElement>(null);
  useFocusRequest(control, focusRequest);
  const { startedTyped } = draft;
  useEffect(() => {
    if (focusRequest !== undefined && focusRequest !== 0 && !startedTyped)
      control.current?.select();
  }, [focusRequest, startedTyped]);
  const name = label ?? ariaLabel;
  return (
    <div
      className="hg-number-field-box"
      data-density={density}
      data-hero={hero ? '' : undefined}
      data-plain={plain ? '' : undefined}
      data-steppers={steppers}
      {...(plain
        ? {}
        : fieldBox({
            focused: draft.focus,
            tone: danger ? 'error' : 'none',
            disabled,
            density,
          }))}
    >
      {steppers ? (
        <Pressable
          className="hg-number-field-step"
          disabled={disabled}
          accessibilityLabel={words.decrease(name)}
          onPress={() => draft.nudge(-1)}
        >
          <StepIcon glyph="minus" />
        </Pressable>
      ) : null}
      {currency ? <CurrencyMark side="before" /> : null}
      <input
        ref={control}
        id={id}
        className="hg-number-field-input"
        data-steppers={steppers}
        data-currency={currency}
        inputMode={signed ? 'text' : 'decimal'}
        placeholder={plain ? EMPTY_PLAIN_FIGURE : undefined}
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
      {/* `unit` is the suffix for "m" and "kWp"; under `currency` the market's symbol stands in. */}
      {currency ? <CurrencyMark side="after" /> : null}
      {unit !== undefined && !currency ? (
        <span className="hg-number-field-unit">{unit}</span>
      ) : null}
      {steppers ? (
        <Pressable
          className="hg-number-field-step"
          disabled={disabled}
          accessibilityLabel={words.increase(name)}
          onPress={() => draft.nudge(1)}
        >
          <StepIcon glyph="plus" />
        </Pressable>
      ) : null}
    </div>
  );
}

/**
 * Money's adornment: the market's currency symbol (`useFormat`, the pack's own), shown always — an
 * empty price field read as any number — on the side the market writes it, with a hairline
 * between it and the amount. The field's name says what it holds, so a reader skips the mark.
 */
function CurrencyMark({ side }: { side: 'before' | 'after' }) {
  const { currencySymbol, symbolPosition } = useFormat();
  if (symbolPosition !== side) return null;
  return (
    <span className="hg-number-field-currency" data-side={side} aria-hidden="true">
      {currencySymbol}
    </span>
  );
}
