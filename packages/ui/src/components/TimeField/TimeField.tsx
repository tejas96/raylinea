import { formatTime } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { useId, useRef, useState } from 'react';
import { useCommitOnUnmount } from '../../primitives/use-commit-on-unmount';
import {
  Combobox,
  ComboboxBox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxOpener,
} from '../../shadcn/combobox';
import { FieldLabel, FieldMessage } from '../../shadcn/field';
import { useFormat } from '../LanguageProvider/use-format';
import type { TimeFieldProps } from './TimeField.types';

export function TimeField({
  label,
  value,
  onChange,
  step = 30,
  from = '00:00',
  to = '23:59',
  near = '09:00',
  disabled = false,
  helper,
  error,
}: TimeFieldProps) {
  const t = useT();
  const format = useFormat();
  const id = useId();
  const [focus, setFocus] = useState(false);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  /** What leaving the field now would mean. The list shuts first, and the typed words go with it. */
  const meant = useRef<string | null>(null);
  const commit = () => {
    if (meant.current !== null) onChange(meant.current);
    meant.current = null;
  };
  useCommitOnUnmount(focus, commit);
  const slots = format.timesFor(typed, { step, from, to });
  // A time typed between two slots has its row too, in its place.
  const own = typed === '' && value !== null && !slots.includes(value);
  const rows = own ? [...slots, value].sort() : slots;
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Combobox
        items={rows}
        filter={null}
        autoHighlight
        value={value}
        itemToStringLabel={(time) => formatTime(format.pack, time)}
        onValueChange={(next) => {
          meant.current = null;
          onChange(next);
        }}
        onInputValueChange={(next, { reason }) => {
          const now = reason === 'input-change' ? next : '';
          setTyped(now);
          if (reason !== 'input-change') return;
          meant.current =
            now.trim() === '' ? null : (format.timesFor(now, { step, from, to })[0] ?? null);
        }}
        open={open}
        onOpenChange={(next, { reason }) => {
          // Shut from inside the field, it shows its old time again: that is what stays.
          if (!next && reason !== 'focus-out' && reason !== 'outside-press') meant.current = null;
          setOpen(next);
        }}
        disabled={disabled}
      >
        <ComboboxBox
          focused={focus || open}
          tone={error === undefined ? 'none' : 'error'}
          disabled={disabled}
          density="expressive"
        >
          <ComboboxInput
            id={id}
            dir={value === null && typed === '' ? undefined : 'ltr'}
            placeholder={t('time.select')}
            aria-invalid={error === undefined ? undefined : true}
            aria-describedby={(error ?? helper) === undefined ? undefined : `${id}-note`}
            onFocus={() => setFocus(true)}
            onBlur={() => {
              setFocus(false);
              commit();
            }}
            onKeyDown={(event) => {
              // On a shut list Base UI's Escape empties the field.
              if (event.key === 'Escape' && !open) event.preventBaseUIHandler();
            }}
          />
          <ComboboxOpener aria-label={t('time.open')} glyph="clock" />
        </ComboboxBox>
        <ComboboxContent className="min-w-36">
          <ComboboxEmpty className="text-sm text-pretty text-muted-foreground not-empty:px-2.5 not-empty:py-2">
            {t('time.none', { from: format.time(from), to: format.time(to) })}
          </ComboboxEmpty>
          <ComboboxList className="outline-none">
            {(time: string) => (
              <ComboboxItem
                key={time}
                value={time}
                className="tabular-nums"
                ref={value === null && typed === '' && time === near ? openAt : undefined}
              >
                {format.time(time)}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldMessage id={`${id}-note`} error={error} helper={helper} />
    </div>
  );
}

/** The list opens at the working day, not at midnight. */
function openAt(row: HTMLElement | null): void {
  const list = row?.closest<HTMLElement>('[data-slot="combobox-content"]');
  if (row && list) list.scrollTop = row.offsetTop - list.clientTop - row.offsetHeight / 4;
}
