'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { useColleagues } from '@raylinea/data/react';
import type { WorkKindName } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import type { Filter, FilterOption } from '@raylinea/ui';
import { useState } from 'react';

interface PersonFilterInput {
  readonly label: TranslatedText;
  /** The line that takes the filter off. */
  readonly any: TranslatedText;
  /** A member's id, or `''`. */
  readonly chosen: string;
  readonly onChange: (id: string | null) => void;
  /** Only those who can have this kind of work. */
  readonly takes?: WorkKindName;
}

/** "Whose": one person of the whole team, found by typing. */
export function usePersonFilter({
  label,
  any,
  chosen,
  onChange,
  takes,
}: PersonFilterInput): Filter {
  const t = useT();
  const [query, setQuery] = useState('');
  /** The one that was pressed: the next words typed can leave them out of the list. */
  const [picked, setPicked] = useState<FilterOption | null>(null);
  const people = useColleagues(query, takes);
  const found =
    people.kind === 'ready' ? people.value.map(({ id, name }) => ({ value: id, label: name })) : [];
  const isKept = picked?.value === chosen && !found.some(({ value }) => value === chosen);
  const options = isKept && picked !== null ? [picked, ...found] : found;
  return {
    key: 'person',
    label,
    any,
    chosen: chosen === '' ? null : chosen,
    finds: { placeholder: t('task.whoPlaceholder'), onQuery: setQuery },
    options,
    onChange: (id) => {
      setPicked(options.find(({ value }) => value === id) ?? null);
      setQuery('');
      onChange(id);
    },
  };
}
