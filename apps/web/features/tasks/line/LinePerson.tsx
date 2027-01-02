'use client';
import { readAs, useColleagues, useKnownMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Chip, ChipMenu, Text } from '@raylinea/ui';
import { useState } from 'react';
import type { TypedLine } from './use-typed-task';

/** Whose it will be: one press shows the people. Who may not give work to others reads that it is their own. */
export function LinePerson({ typed }: { typed: TypedLine }) {
  const t = useT();
  const me = useKnownMe()?.member?.id;
  const [search, setSearch] = useState('');
  const { person, offered, setPerson, mayGive } = typed;
  const people = useColleagues(search, 'task', { enabled: mayGive && person === null });
  if (!mayGive) return <Text color="secondary">{t('task.onlyForYou')}</Text>;
  if (person !== null) {
    return (
      <Chip active onClick={() => setPerson(null)}>
        {t('task.forPerson', { who: person.label })}
      </Chip>
    );
  }
  return (
    <>
      {offered.map((each) => (
        <Chip key={each.value} active={false} onClick={() => setPerson(each)}>
          {t('task.forPerson', { who: each.label })}
        </Chip>
      ))}
      <ChipMenu
        glyph="user"
        label={t('task.forWhom')}
        finds={{ onQuery: setSearch, placeholder: t('task.whoPlaceholder') }}
        options={readAs(people, (all) =>
          all.filter(({ id }) => id !== me).map(({ id, name }) => ({ value: id, label: name })),
        )}
        none={t('team.none')}
        onPick={({ value, label }) => setPerson({ value, label })}
      >
        {t('task.forMe')}
      </ChipMenu>
    </>
  );
}
