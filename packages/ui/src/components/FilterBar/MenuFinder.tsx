import { useState } from 'react';
import { SearchField } from '../SearchField/SearchField';
import type { Filter } from './FilterBar.types';

const LEAVES_FIELD: ReadonlySet<string> = new Set(['ArrowDown', 'ArrowUp', 'Escape', 'Tab']);

/** Letters typed here are for the field: the menu would jump to the option that begins with them. */
export function MenuFinder({ placeholder, onQuery }: NonNullable<Filter['finds']>) {
  const [query, setQuery] = useState('');
  const type = (next: string) => {
    setQuery(next);
    onQuery(next);
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it keeps the field's letters from the menu
    <div
      className="p-1"
      onKeyDown={(event) => {
        if (!LEAVES_FIELD.has(event.key)) event.stopPropagation();
      }}
    >
      <SearchField
        autoFocus
        value={query}
        onChange={type}
        onClear={() => type('')}
        placeholder={placeholder}
      />
    </div>
  );
}
