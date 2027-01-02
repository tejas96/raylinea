import { Radio, RadioGroup } from '../../shadcn/radio-group';
import type { ColourChoiceProps } from './ColourChoice.types';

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
          return (
            <Radio
              key={option.value}
              value={option.value}
              aria-label={option.label}
              // No words stand on it: the dot is the colour itself, and so it has no name of the theme.
              style={{ backgroundColor: `light-dark(${option.light}, ${option.dark})` }}
              // On a dark page a dark colour has no edge of its own, so a line goes round it.
              className="size-6 inset-ring-0 ring-offset-2 ring-offset-card before:hidden after:absolute after:-inset-2.5 after:content-[''] data-checked:ring-2 data-checked:ring-foreground dark:inset-ring dark:inset-ring-placeholder *:data-[slot=radio-indicator]:hidden"
            />
          );
        })}
      </RadioGroup>
      <span className="text-sm text-muted-foreground">{chosen?.label}</span>
    </div>
  );
}
