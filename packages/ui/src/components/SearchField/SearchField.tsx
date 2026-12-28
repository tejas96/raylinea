import type { CSSProperties } from 'react';
import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { classNames } from '../../primitives/class-names';
import { fieldBox } from '../../primitives/FieldBox';
import { closingPress, type FocusHandle } from '../../primitives/FocusAfter';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { FiltersButton } from '../FilterBar';
import { clearActOf, searchName } from './SearchField.logic';
import type { SearchFieldProps } from './SearchField.types';

type WebSearchFieldProps = SearchFieldProps & {
  className?: string;
  style?: CSSProperties;
};

type SearchPillProps = Omit<
  SearchFieldProps,
  'onFilterClick' | 'filterCount' | 'filterLabel' | 'filterActiveLabel'
> & {
  className?: string;
  style?: CSSProperties;
};

/**
 * A search input with a leading magnifier: a field (`FieldBox`), its height every field's. It is the
 * first control on every records screen: leads, projects, payments, call log. With `onFilterClick`
 * the filter button rides beside it — the one way into the filter sheet on a list screen.
 */
export function SearchField(props: WebSearchFieldProps) {
  if (props.onFilterClick === undefined) return <SearchPill {...props} />;
  const { onFilterClick, filterCount, filterLabel, filterActiveLabel, className, style, ...pill } =
    props;
  return (
    <div className={classNames('hg-search-field-row', className)} style={style}>
      <SearchPill {...pill} />
      <FiltersButton
        onClick={onFilterClick}
        count={filterCount}
        label={filterLabel}
        activeLabel={filterActiveLabel}
      />
    </div>
  );
}

function SearchPill({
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
}: SearchPillProps) {
  const [focus, setFocus] = useState(false);
  const input = useRef<FocusHandle>(null);
  /* The clear leaves with the value it cleared: focus goes back to the field, to type again. */
  const clearAct = clearActOf(value, onClear, clearLabel);
  useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }), []);
  /* Taken once, as the field arrives: the attribute would take it before an overlay's own focus. */
  // biome-ignore lint/correctness/useExhaustiveDependencies: the field takes the keyboard once, on arrival
  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, []);
  return (
    <div
      className={classNames('hg-search-field', className)}
      {...fieldBox({ focused: focus, disabled, density: 'expressive' })}
      style={style}
    >
      <span className="hg-search-field-glyph">
        <ShellGlyph name="search" size="sm" tone="current" />
      </span>
      <input
        ref={(element) => {
          input.current = element;
        }}
        className="hg-search-field-input"
        type="search"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        aria-label={searchName(ariaLabel, placeholder)}
        onChange={(event) => onChange?.(event.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
      />
      {clearAct !== null ? (
        <button
          type="button"
          className="hg-search-field-clear"
          aria-label={clearAct.label}
          onClick={closingPress(input)(clearAct.clear)}
        >
          <span className="hg-search-field-clear-pill">
            <ShellGlyph name="close" size="dense" tone="current" />
          </span>
        </button>
      ) : null}
    </div>
  );
}
