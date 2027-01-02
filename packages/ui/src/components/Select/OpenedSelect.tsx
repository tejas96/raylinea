import { useT } from '@raylinea/i18n/react';
import { useId, useState } from 'react';
import { fieldBox } from '../../primitives/FieldBox';
import type { Started } from '../../primitives/late';
import { cn } from '../../shadcn/cn';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import {
  Select as BaseSelect,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../../shadcn/select';
import { SELECT_SMALL } from '../../shadcn/select-field';
import { ActionReason } from '../ActionReason';
import { optionsOf } from './Select.logic';
import type { SelectOption, WebSelectProps } from './Select.types';

/** The select with all it does, as soon as its code is there. */
export function OpenedSelect({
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
  startsOpen = false,
}: Started<WebSelectProps>) {
  const t = useT();
  const [open, setOpen] = useState(startsOpen);
  const noteId = useId();
  const items = optionsOf(options);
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
          className={cn(density === 'functional' && SELECT_SMALL)}
          aria-label={label === undefined ? ariaLabel : undefined}
          aria-describedby={(error ?? helper) === undefined ? undefined : noteId}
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
          <SelectValue placeholder={placeholder ?? t('select.placeholder')} />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <Option key={item.value} option={item} />
          ))}
        </SelectContent>
      </BaseSelect>
      <FieldMessage id={noteId} error={error} helper={helper} />
    </div>
  );
}

/** One option; why it is off is its second line, never a tooltip. */
function Option({ option }: { option: SelectOption }) {
  const off = option.disabled === true;
  const reason = off ? option.disabledReason : undefined;
  const { about } = option;
  return (
    <SelectItem value={option.value} disabled={off}>
      <span className="flex min-w-0 flex-col gap-0.5">
        <SelectItemText>{option.label}</SelectItemText>
        {about === undefined ? null : (
          <span className="text-xs text-pretty text-muted-foreground">{about}</span>
        )}
        {reason === undefined ? null : <ActionReason reason={reason} />}
      </span>
    </SelectItem>
  );
}
