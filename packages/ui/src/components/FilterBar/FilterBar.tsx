import { useT } from '@raylinea/i18n/react';
import { useRef } from 'react';
import type { FocusHandle } from '../../primitives/FocusAfter';
import { Button } from '../../shadcn/button';
import { cn } from '../../shadcn/cn';
import { Pop } from '../../shadcn/pop';
import { SearchField } from '../SearchField/SearchField';
import { isAsked } from './FilterBar.logic';
import type { FilterBarProps } from './FilterBar.types';
import { FilterButton } from './FilterButton';

/** The letters first, then the questions; what does not fit goes on a second line. */
export function FilterBar({ label, search, filters, other, onClear }: FilterBarProps) {
  const t = useT();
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
          className={cn(
            'md:max-w-72 md:flex-1 md:basis-36',
            // One question alone has room beside the letters on a phone too.
            filters.length === 1 && other === undefined ? 'flex-1 basis-48' : 'w-full',
          )}
        />
      )}
      {filters.map((filter) => (
        <FilterButton key={filter.key} filter={filter} />
      ))}
      {other?.field}
      <Pop show={isAsked(filters, search) || other?.isAsked === true} className="inline-flex">
        <Button variant="ghost" className="px-3" onClick={clear}>
          {t('filter.clear')}
        </Button>
      </Pop>
    </fieldset>
  );
}
