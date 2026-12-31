'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { Button } from '@raylinea/ui';
import { type ReactNode, type RefObject, useRef } from 'react';

/**
 * One field of a company frame's form. On a phone the field typed in
 * stands alone over the keyboard, with *Next*.
 */

export const NUMBER_LIMITS = [
  'panelLongM',
  'lowM',
  'spanM',
  'tiltDeg',
  'windMs',
  'houseM',
] as const;
export type NumberLimit = (typeof NUMBER_LIMITS)[number];
/** A field a phone types in alone, in the order *Next* goes. */
type Typed = 'name' | 'by' | 'number' | NumberLimit | 'ground';

/** What a phone types now: one field at a time over the keyboard, its *Next* going to the one after. */
export interface Typing {
  readonly on: Typed | null;
  readonly order: readonly Typed[];
  readonly phone: boolean;
  readonly set: (on: Typed | null) => void;
  readonly holder: RefObject<HTMLDivElement | null>;
  readonly words: { readonly next: TranslatedText; readonly done: TranslatedText };
}

/** *Next* to the field after, on the same keyboard; *Done* after the last puts the keyboard away. */
function typedNext(typing: Typing, key: Typed) {
  const after = typing.order[typing.order.indexOf(key) + 1];
  const input =
    after === undefined
      ? null
      : typing.holder.current?.querySelector<HTMLInputElement>(`[data-field="${after}"] input`);
  if (after === undefined || input === null || input === undefined) {
    typing.set(null);
    (document.activeElement as HTMLElement | null)?.blur();
    return;
  }
  typing.set(after);
  input.focus();
}

/** A field's value as the form holds it, and how it is put back. */
export interface FieldKept<Value> {
  readonly value: Value;
  readonly set: (value: Value) => void;
}

/**
 * A field: on a phone a tap shrinks the sheet to it, with its *Next* or *Done* beside it. Esc in it
 * takes back what was typed there since it was entered, and leaves the form open: a field set as it
 * is typed is put back by `kept`; one that `takesBack` its typing itself (a length) has done so when the
 * Esc comes here. In either, an Esc with nothing typed goes on to the form.
 */
export function FrameField<Value>({
  field,
  label,
  typing,
  kept,
  takesBack = false,
  hint = null,
  children,
}: {
  field: Typed;
  label: string;
  typing: Typing;
  kept?: FieldKept<Value>;
  /** The field takes its own typing back on Esc, and hands on one with nothing typed. */
  takesBack?: boolean;
  hint?: string | null;
  children: ReactNode;
}) {
  const on = typing.on === field;
  const was = useRef<{ readonly value: Value } | null>(null);
  return (
    <fieldset
      aria-label={label}
      className="hg-steel-frame-field"
      data-field={field}
      data-on={on}
      onFocus={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          was.current = kept === undefined ? null : { value: kept.value };
        if (typing.phone) typing.set(field);
      }}
      onBlur={(event) => {
        if (!typing.holder.current?.contains(event.relatedTarget as Node | null)) typing.set(null);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || takesBack) return;
        const back = was.current;
        // Nothing typed here to take back: the Esc is the form's.
        if (kept !== undefined && (back === null || Object.is(back.value, kept.value))) return;
        // The field has the Esc: the form stays.
        event.preventDefault();
        if (kept !== undefined && back !== null) kept.set(back.value);
      }}
      // A press on *Next* keeps the keyboard: focus stays in the field until *Next* moves it.
      onMouseDown={(event) => {
        if ((event.target as Element).closest('.hg-steel-frame-next')) event.preventDefault();
      }}
    >
      {children}
      {on ? (
        <span className="hg-steel-frame-next">
          <Button variant="primary" size="md" onClick={() => typedNext(typing, field)}>
            {field === typing.order.at(-1) ? typing.words.done : typing.words.next}
          </Button>
        </span>
      ) : null}
      {hint === null ? null : <span className="hg-steel-frame-hint">{hint}</span>}
    </fieldset>
  );
}
