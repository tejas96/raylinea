import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { ResolvedStep } from './resolve-steps';
import { rowStateWord, spokenStep } from './resolve-steps';
import { isLastStep, isStepClickable } from './Stepper.logic';
import type { StepperWords } from './Stepper.types';
import { StepperMarker } from './StepperMarker';

interface StepperRowProps {
  connector?: boolean;
  current: number;
  index: number;
  onStepClick?: (index: number) => void;
  step: ResolvedStep;
  total: number;
  words: StepperWords;
}

/** One row per step — the body of the list of steps, and the desktop rail's row. */
export function StepperRow({
  connector = false,
  current,
  index,
  onStepClick,
  step,
  total,
  words,
}: StepperRowProps) {
  const clickable = isStepClickable(step, onStepClick !== undefined);
  const word = rowStateWord(step, words);
  const active = index === current;
  return (
    <li className="hg-stepper-item">
      {connector && !isLastStep(index, total) ? (
        <span
          className="hg-stepper-connector"
          aria-hidden="true"
          data-done={step.state === 'done'}
        />
      ) : null}
      <button
        className="hg-stepper-row"
        type="button"
        disabled={!clickable}
        aria-current={active ? 'step' : undefined}
        aria-label={spokenStep(step, index, total, words)}
        data-clickable={clickable}
        onClick={clickable ? () => onStepClick?.(index) : undefined}
      >
        <StepperMarker index={index} step={step} />
        <span className="hg-stepper-body">
          <span className="hg-stepper-name" data-active={active} data-state={step.state}>
            {step.label}
          </span>
          <span className="hg-stepper-word" data-state={step.state}>
            {word}
          </span>
        </span>
        {clickable && !active ? (
          <span className="hg-stepper-chevron">
            <ShellGlyph name="chevron-right" size="sm" tone="current" />
          </span>
        ) : null}
      </button>
    </li>
  );
}
