import type { CSSProperties } from 'react';
import { Radio, RadioGroup } from '../../shadcn/radio-group';
import type { ColourChoiceProps } from './ColourChoice.types';

type Dot = CSSProperties & Readonly<Record<'--rl-dot', string>>;

export function ColourChoice<Value extends string>({
  label,
  options,
  value,
  onChange,
}: ColourChoiceProps<Value>) {
  const chosen = options.find((option) => option.value === value);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <RadioGroup
        value={value}
        onValueChange={(next) => {
          const option = options.find((each) => each.value === next);
          if (option !== undefined) onChange(option.value);
        }}
        aria-label={label}
        className="flex gap-3"
      >
        {options.map((option) => {
          const colour = `light-dark(${option.light}, ${option.dark})`;
          // No words stand on it: the dot is the colour itself, and so it has no name of the theme.
          const dot: Dot = { '--rl-dot': colour, backgroundColor: colour };
          return (
            <Radio
              key={option.value}
              value={option.value}
              aria-label={option.label}
              style={dot}
              className="size-6 inset-ring-0 ring-offset-2 ring-offset-card before:hidden after:absolute after:-inset-2.5 after:content-[''] data-checked:ring-2 data-checked:ring-(--rl-dot) *:data-[slot=radio-indicator]:hidden"
            />
          );
        })}
      </RadioGroup>
      <span className="text-sm text-muted-foreground">{chosen?.label}</span>
    </div>
  );
}
