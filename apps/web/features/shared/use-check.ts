'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { useState } from 'react';

/** The request for the keyboard as a page opens; a wrong field asks with a higher one. */
const OPENED = 1;

type Found<Field extends string> = Partial<Record<Field, TranslatedText>>;

/**
 * What is wrong in a form, by field. The first wrong field takes the keyboard, and a field's words go as
 * it is typed in again.
 */
export function useCheck<Field extends string>() {
  const [errors, setErrors] = useState<Found<Field>>({});
  const [focus, setFocus] = useState<{ field: Field | null; at: number }>({
    field: null,
    at: OPENED,
  });
  const forget = (field: Field) => setErrors(({ [field]: _, ...others }) => others as Found<Field>);
  return {
    /** What an input takes: its error, and the keyboard when it is the first wrong one or opens the page. */
    field: <Value>(field: Field, onChange: (value: Value) => void, isFirst = false) => ({
      error: errors[field],
      focusRequest: focus.field === field ? focus.at : isFirst ? OPENED : undefined,
      onChange: (value: Value) => {
        if (errors[field] !== undefined) forget(field);
        onChange(value);
      },
    }),
    /** The wrong fields in the order they stand on the page. Answers whether the form can go. */
    passes(found: readonly (readonly [Field, TranslatedText | null])[]): boolean {
      const wrong = found.filter((each): each is [Field, TranslatedText] => each[1] !== null);
      setErrors(Object.fromEntries(wrong) as Found<Field>);
      const first = wrong[0];
      if (first !== undefined) setFocus(({ at }) => ({ field: first[0], at: at + 1 }));
      return first === undefined;
    },
    forget,
    /** For a part that is no text field and takes no keyboard: a list to choose from. */
    errorOf: (field: Field): TranslatedText | undefined => errors[field],
  };
}
