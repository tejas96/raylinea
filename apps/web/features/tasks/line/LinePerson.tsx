'use client';
import { useT } from '@raylinea/i18n/react';
import { Chip, Dialog, Text } from '@raylinea/ui';
import { useState } from 'react';
import { PersonPick } from '../person/PersonPick';
import type { TypedLine } from './use-typed-task';

/** Whose it will be. Who may not give work to others reads that it is their own. */
export function LinePerson({ typed }: { typed: TypedLine }) {
  const t = useT();
  const [isAsking, setAsking] = useState(false);
  const { person, setPerson, mayGive } = typed;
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
      <Chip glyph="user" onClick={() => setAsking(true)}>
        {t('task.forMe')}
      </Chip>
      <Dialog open={isAsking} onClose={() => setAsking(false)} title={t('task.forWhom')}>
        <PersonPick
          label={t('field.assignee')}
          value={null}
          onChange={(next) => {
            setPerson(next);
            setAsking(false);
          }}
        />
      </Dialog>
    </>
  );
}
