'use client';

import { Toggle } from '@animate-ui/react/primitives/base-ui/toggle';
import { ToggleGroup as AnimatedGroup } from '@animate-ui/react/primitives/base-ui/toggle-group';
import { cn } from 'cn';

type Props<Value extends string> = {
  label: string;
  /** No open choice shows no mark. */
  value: Value | undefined;
  choices: readonly { value: Value; label: string }[];
  /** Also called for the open choice, so a press can play it again. */
  onChoose: (value: Value) => void;
  className?: string;
};

/** One choice out of a few. The dark mark slides to the open choice. */
export function ChoiceGroup<Value extends string>(props: Props<Value>) {
  const { label, value, choices, onChoose, className } = props;
  return (
    <AnimatedGroup
      aria-label={label}
      value={value ? [value] : []}
      className={cn('flex', className)}
    >
      {choices.map((choice) => (
        <Toggle
          key={choice.value}
          value={choice.value}
          onClick={() => onChoose(choice.value)}
          className="h-target flex-1 cursor-pointer rounded-[16px] px-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors duration-(--feedback) aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:px-[18px] sm:text-[15px]"
        >
          {choice.label}
        </Toggle>
      ))}
    </AnimatedGroup>
  );
}
