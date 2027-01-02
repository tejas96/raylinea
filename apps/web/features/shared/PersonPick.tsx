'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { readAs, useColleagues, usePartners } from '@raylinea/data/react';
import type { RolePreset, WorkKindName } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Combobox, type ComboboxOption } from '@raylinea/ui';
import { useState } from 'react';

interface PersonPickProps {
  readonly label: TranslatedText;
  readonly value: ComboboxOption | null;
  /** Only those who can have this kind of work. */
  readonly takes?: WorkKindName;
  /** Who does this as a rule stands above the others. */
  readonly first?: RolePreset;
  readonly onChange: (person: ComboboxOption | null) => void;
  /** Those who bring leads from outside, in place of the team. */
  readonly isPartner?: boolean;
  /** Nobody is an answer too. */
  readonly canClear?: boolean;
  /** Somebody has just asked who. */
  readonly startsOpen?: boolean;
}

/** One colleague, found by typing: also the hundred-and-first. */
export function PersonPick({
  label,
  value,
  takes,
  first,
  isPartner = false,
  onChange,
  canClear,
  startsOpen,
}: PersonPickProps) {
  const t = useT();
  const [query, setQuery] = useState('');
  const team = useColleagues(query, takes, { enabled: !isPartner, first });
  const partners = usePartners(query, { enabled: isPartner });
  const found = isPartner ? partners : team;
  return (
    <Combobox
      label={label}
      placeholder={t('task.whoPlaceholder')}
      value={value}
      canClear={canClear}
      startsOpen={startsOpen}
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
