import type { CSSProperties } from 'react';
import { useId } from 'react';
import { Checkbox as BaseCheckbox } from '../../shadcn/checkbox';
import { cn } from '../../shadcn/cn';
import type { CheckboxProps } from './Checkbox.types';

interface WebCheckboxProps extends CheckboxProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * shadcn's checkbox, moved by Animate UI, under this package's contract.
 *
 * The box is drawn smaller than its target: the label is the hit box. A bare box sits in the middle
 * of it; a labelled one starts at its edge. A tick with no visible label (a table's selection column)
 * is named by `ariaLabel`.
 */
export function Checkbox({
  checked = false,
  onChange,
  label,
  disabled = false,
  id,
  ariaLabel,
  className,
  style,
}: WebCheckboxProps) {
  const autoId = useId();
  const cid = id ?? autoId;
  const labelled = label !== undefined;
  return (
    <label
      htmlFor={cid}
      className={cn(
        'hg-checkbox inline-flex min-h-touch min-w-touch cursor-pointer items-center gap-2',
        labelled ? 'justify-start' : 'justify-center',
        disabled && 'cursor-not-allowed',
        className,
      )}
      style={style}
    >
      <BaseCheckbox
        id={cid}
        checked={checked}
        disabled={disabled}
        aria-label={labelled ? undefined : ariaLabel}
        onCheckedChange={(next) => onChange?.(next)}
      />
      {labelled ? (
        <span className={cn('text-sm', disabled ? 'text-muted-foreground' : 'text-foreground')}>
          {label}
        </span>
      ) : null}
    </label>
  );
}
