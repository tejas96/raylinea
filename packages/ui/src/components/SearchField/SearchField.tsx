import type { CSSProperties } from 'react';
import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { FocusHandle } from '../../primitives/FocusAfter';
import { InputBox, InputControl } from '../../shadcn/input';
import { Pop } from '../../shadcn/pop';
import { Press } from '../../shadcn/press';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { clearActOf } from './SearchField.logic';
import type { SearchFieldProps } from './SearchField.types';

type WebSearchFieldProps = SearchFieldProps & {
  className?: string;
  style?: CSSProperties;
};

/** The one search look: a field with a magnifier before its words, and a clear press once it has some. */
export function SearchField({
  value,
  onChange,
  placeholder,
  onClear,
  clearLabel,
  disabled = false,
  ariaLabel,
  autoFocus = false,
  ref,
  className,
  style,
}: WebSearchFieldProps) {
  const [focus, setFocus] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const clearAct = clearActOf(value, onClear, clearLabel);
  useImperativeHandle(ref, (): FocusHandle => ({ focus: () => input.current?.focus() }), []);
  /* Taken once, as the field arrives: the attribute would take it before an overlay's own focus. */
  // biome-ignore lint/correctness/useExhaustiveDependencies: the field takes the keyboard once, on arrival
  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, []);
  return (
    <InputBox
      focused={focus}
      disabled={disabled}
      density="expressive"
      className={className}
      style={style}
    >
      <span className="inline-flex shrink-0 text-placeholder">
        <ShellGlyph name="search" size="sm" tone="current" />
      </span>
      <InputControl
        ref={input}
        // The browser draws a clear press of its own in a search input.
        className="[&::-webkit-search-cancel-button]:hidden"
        type="search"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        onChange={(event) => onChange?.(event.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
      />
      <Pop show={clearAct !== null} className="-me-3 inline-flex self-stretch">
        <Press
          sink="icon"
          className="group grid min-w-touch cursor-pointer place-items-center rounded-md px-2 text-muted-foreground hover:text-foreground"
          aria-label={clearAct?.label}
          onClick={() => {
            clearAct?.clear();
            // Now, not once the press has left: it holds the focus while it pops out.
            input.current?.focus({ preventScroll: true });
          }}
        >
          <span className="grid size-5 place-items-center rounded-sm bg-muted transition-colors group-hover:bg-accent">
            <ShellGlyph name="close" size="dense" tone="current" />
          </span>
        </Press>
      </Pop>
    </InputBox>
  );
}
