import type { TranslatedText } from '@raylinea/contracts';
import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { ResolvedStep } from './resolve-steps';
import { indicatorFacts } from './Stepper.logic';
import type { StepperWords } from './Stepper.types';

interface NavButtonProps {
  direction: number;
  disabled: boolean;
  name: TranslatedText;
  onPress: () => void;
}

function NavButton({ direction, disabled, name, onPress }: NavButtonProps) {
  return (
    <button
      className="hg-stepper-nav"
      type="button"
      aria-label={name}
      disabled={disabled}
      onClick={onPress}
    >
      <ShellGlyph
        name={direction < 0 ? 'chevron-left' : 'chevron-right'}
        size="sm"
        tone="current"
      />
    </button>
  );
}

interface StepperIndicatorProps {
  className?: string;
  index: number;
  onOpenStepList?: () => void;
  onStepClick?: (index: number) => void;
  resolved: readonly ResolvedStep[];
  style?: CSSProperties;
  words: StepperWords;
}

/**
 * The compact mobile bar: `‹ 3 / 9 · Panel layout ›`, with a total error count when any step has
 * one. Back is always available, and under the default `free` mode so is Next — the
 * "Back/Next always navigate". Under `reachability="entered"` Next only enters a started step.
 */
export function StepperIndicator({
  className,
  index,
  onOpenStepList,
  onStepClick,
  resolved,
  style,
  words,
}: StepperIndicatorProps) {
  const { total, name, errors, backOff, nextOff } = indicatorFacts(
    resolved,
    index,
    onStepClick !== undefined,
  );
  return (
    <div className={classNames('hg-stepper-indicator', className)} style={style}>
      <NavButton
        direction={-1}
        disabled={backOff}
        name={words.previousStep}
        onPress={() => onStepClick?.(index - 1)}
      />
      <button
        className="hg-stepper-open"
        type="button"
        onClick={onOpenStepList}
        aria-haspopup="dialog"
        disabled={onOpenStepList === undefined}
      >
        <span className="hg-stepper-count">{`${index + 1} / ${total}`}</span>
        <span className="hg-stepper-dot-sep" aria-hidden="true" />
        <span className="hg-stepper-current">{name}</span>
        {errors > 0 ? <span className="hg-stepper-errors">{words.toFix(errors)}</span> : null}
        <span className="hg-stepper-chevron">
          <ShellGlyph name="chevron" size="dense" tone="current" />
        </span>
      </button>
      <NavButton
        direction={1}
        disabled={nextOff}
        name={words.nextStep}
        onPress={() => onStepClick?.(index + 1)}
      />
    </div>
  );
}
