import { useRef } from 'react';
import type { FocusHandle } from '../../primitives/FocusAfter';
import { Button } from '../../shadcn/button';
import { Pop } from '../../shadcn/pop';
import { SearchField } from '../SearchField/SearchField';
import { isAsked } from './FilterBar.logic';
import type { FilterBarProps } from './FilterBar.types';
import { FilterButton } from './FilterButton';

/** The letters first, then the questions; what does not fit goes on a second line. */
export function FilterBar({ label, search, filters, onClear, words }: FilterBarProps) {
  const field = useRef<FocusHandle>(null);
  const bar = useRef<HTMLFieldSetElement>(null);
  const clear = () => {
    onClear();
    // Now: the button holds the keyboard while it pops out.
    (field.current ?? bar.current?.querySelector('button'))?.focus({ preventScroll: true });
  };
  return (
    <fieldset
      ref={bar}
      aria-label={label}
      className="m-0 flex min-w-0 flex-wrap items-center gap-2 border-0 p-0"
    >
      {search === undefined ? null : (
        <SearchField
          ref={field}
          value={search.value}
          onChange={search.onChange}
          onClear={() => search.onChange('')}
          placeholder={search.placeholder}
          clearLabel={search.clearLabel}
          className="w-full md:w-72"
        />
      )}
      {filters.map((filter) => (
        <FilterButton key={filter.key} filter={filter} words={words} />
      ))}
      <Pop show={isAsked(filters, search)} className="inline-flex">
        <Button variant="ghost" className="px-3" onClick={clear}>
          {words.clear}
        </Button>
      </Pop>
    </fieldset>
  );
}
