import type { CSSProperties } from 'react';
import { useId, useState } from 'react';
import { fieldBox } from '../../primitives/FieldBox';
import { cn } from '../../shadcn/cn';
import { FIELD_LABEL, FieldNote } from '../../shadcn/field';
import {
  Select as BaseSelect,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../../shadcn/select';
import { ActionReason } from '../ActionReason';
import { useOverlayLayer } from '../Sheet/use-overlay-dismiss';
import type { SelectOption, SelectProps } from './Select.types';

interface WebSelectProps extends SelectProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * A field that takes one of a list: shadcn's select, moved by Animate UI, under this package's
 * contract. The arrows, Home, End and typed letters walk the list, and Escape leaves the value as it
 * was. An option that is off stays in the walk, so its reason is heard.
 */
export function Select({
  value,
  onChange,
  options,
  label,
  placeholder,
  density = 'expressive',
  disabled = false,
  helper,
  error,
  name,
  ariaLabel,
  className,
  style,
}: WebSelectProps) {
  const [open, setOpen] = useState(false);
  useOverlayLayer(open);
  const noteId = useId();
  const items = options.map((option) =>
    typeof option === 'string' ? { value: option, label: option } : option,
  );
  const note = error ?? helper;
  return (
    <div className={cn('min-w-0', className)} style={style}>
      <BaseSelect
        items={items}
        // A value the list does not hold is no choice: the field shows its placeholder.
        value={items.find((item) => item.value === value)?.value ?? null}
        onValueChange={(next: string | null) => {
          if (next !== null) onChange?.(next);
        }}
        open={open}
        onOpenChange={setOpen}
        modal={false}
        disabled={disabled}
        name={name}
      >
        {label === undefined ? null : <SelectLabel className={FIELD_LABEL}>{label}</SelectLabel>}
        <SelectTrigger
          className={cn(density === 'functional' && 'h-control-sm')}
          aria-label={label === undefined ? ariaLabel : undefined}
          aria-describedby={note === undefined ? undefined : noteId}
          aria-invalid={error === undefined ? undefined : true}
          {...fieldBox({
            focused: open,
            tone: error === undefined ? 'none' : 'error',
            disabled,
            density,
          })}
          // A letter finds a row in the open list; on the shut field it would change the value unseen.
          onKeyDown={(event) => {
            if (!open && event.key.length === 1 && event.key !== ' ') event.preventBaseUIHandler();
          }}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <Option key={item.value} option={item} />
          ))}
        </SelectContent>
      </BaseSelect>
      {note === undefined ? null : (
        <FieldNote id={noteId} error={error !== undefined}>
          {note}
        </FieldNote>
      )}
    </div>
  );
}

/** One option; why it is off is its second line, never a tooltip. */
function Option({ option }: { option: SelectOption }) {
  const off = option.disabled === true;
  const reason = off ? option.disabledReason : undefined;
  return (
    <SelectItem value={option.value} disabled={off}>
      <span className="flex min-w-0 flex-col gap-0.5">
        <SelectItemText>{option.label}</SelectItemText>
        {reason === undefined ? null : <ActionReason reason={reason} />}
      </span>
    </SelectItem>
  );
}
