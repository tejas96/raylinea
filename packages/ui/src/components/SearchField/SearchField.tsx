import { useT } from '@raylinea/i18n/react';
import type { CSSProperties } from 'react';
import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { FocusHandle } from '../../primitives/FocusAfter';
import { ClearPress } from '../../shadcn/clear-press';
import { InputBox, InputControl } from '../../shadcn/input';
import { ShellGlyph } from '../AppShell/ShellGlyph';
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
  disabled = false,
  ariaLabel,
  autoFocus = false,
  ref,
  className,
  style,
}: WebSearchFieldProps) {
  const t = useT();
  const [focus, setFocus] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const clears = onClear !== undefined && value !== undefined && value !== '';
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
      <ClearPress
        label={clears ? t('search.clear') : undefined}
        className="-me-3"
        onPress={() => {
          onClear?.();
          // Now, not once the press has left: it holds the focus while it pops out.
          input.current?.focus({ preventScroll: true });
        }}
      />
    </InputBox>
  );
}
