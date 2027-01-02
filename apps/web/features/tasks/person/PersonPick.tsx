'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { readAs, useColleagues } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Combobox, type ComboboxOption } from '@raylinea/ui';
import { useState } from 'react';

interface PersonPickProps {
  readonly label: TranslatedText;
  readonly value: ComboboxOption | null;
  readonly onChange: (person: ComboboxOption | null) => void;
}

/** One colleague who can be given a to-do, found by typing: also the hundred-and-first. */
export function PersonPick({ label, value, onChange }: PersonPickProps) {
  const t = useT();
  const [query, setQuery] = useState('');
  const found = useColleagues(query, 'task');
  return (
    <Combobox
      label={label}
      placeholder={t('task.whoPlaceholder')}
      value={value}
      onChange={onChange}
      options={{
        onQuery: setQuery,
        found: readAs(found, (people) =>
          people.map(({ id, name }) => ({ value: id, label: name })),
        ),
      }}
    />
  );
}
