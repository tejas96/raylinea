import type { BaseUIEvent } from '@base-ui/react/types';
import { type KeyboardEvent, useId, useRef, useState } from 'react';
import type { ComboboxShared } from './Combobox.types';
import { isSame, nameOf, useOptions } from './use-options';

/** What `Combobox` and `MultiCombobox` share: each part's props, by the part they go to. */
export function useComboboxField({
  options,
  add,
  disabled = false,
  startsOpen = false,
  helper,
  error,
}: Omit<ComboboxShared, 'label' | 'placeholder'>) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [focus, setFocus] = useState(false);
  const [open, setOpen] = useState(startsOpen);
  const { query, found, none, rows, onInputValueChange } = useOptions(options, add);

  const onKeyDown = (event: BaseUIEvent<KeyboardEvent<HTMLInputElement>>) => {
    // On a shut list Base UI's Escape empties the field, and a dialog round it never hears the key.
    if (event.key === 'Escape' && !open) event.preventBaseUIHandler();
    const waits = found.kind === 'loading' || found.kind === 'failed';
    if (event.key !== 'Enter' || !open || !waits) return;
    // The rows are still those of the last words, or there are none: Enter would take a wrong one, or
    // shut the list and empty the field. The words stay, and a failed list is asked for again.
    event.preventDefault();
    event.preventBaseUIHandler();
    if (found.kind === 'failed') found.retry();
  };

  return {
    id,
    input,
    root: {
      items: rows,
      filter: null,
      autoHighlight: true,
      itemToStringLabel: nameOf,
      isItemEqualToValue: isSame,
      onInputValueChange,
      open,
      onOpenChange: setOpen,
      disabled,
    },
    box: {
      focused: focus || open,
      tone: error === undefined ? 'none' : 'error',
      disabled,
      density: 'expressive',
    },
    field: {
      ref: input,
      id,
      'aria-invalid': error === undefined ? undefined : true,
      'aria-describedby': (error ?? helper) === undefined ? undefined : `${id}-note`,
      onFocus: () => setFocus(true),
      onBlur: () => setFocus(false),
      onKeyDown,
    },
    list: { query, found, none, add, input },
    note: { id: `${id}-note`, error, helper },
  } as const;
}
