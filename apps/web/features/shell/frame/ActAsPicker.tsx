'use client';
import { useActable } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Avatar, ListRow, ReadFrame, SearchField, SidePanel, Text } from '@raylinea/ui';
import { useState } from 'react';
import { useFaces, useRoleName, useRolesNamed, useSeeAs } from '../../shared';

const FACE = 28;

interface ActAsPickerProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** Whom the owner works as, found by name or by role, from any page. */
export function ActAsPicker({ open, onClose }: ActAsPickerProps) {
  const t = useT();
  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title={t('shell.actAs')}
      subtitle={t('shell.actAsWhat')}
    >
      <People onClose={onClose} />
    </SidePanel>
  );
}

function People({ onClose }: { onClose: () => void }) {
  const t = useT();
  const roleName = useRoleName();
  const [typed, setTyped] = useState('');
  const people = useActable(typed, useRolesNamed(typed));
  const faceOf = useFaces(people.kind === 'ready' ? people.value.items : []);
  const { actAs } = useSeeAs();
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <SearchField
        value={typed}
        onChange={setTyped}
        onClear={() => setTyped('')}
        placeholder={t('shell.actAsFind')}
      />
      <ReadFrame
        read={people}
        isNone={({ items }) => items.length === 0}
        failed={t('list.failed')}
        empty={
          <Text color="secondary">
            {typed.trim() === '' ? t('shell.actAsNobody') : t('shell.actAsNone')}
          </Text>
        }
      >
        {(page) => (
          <ul className="flex flex-col">
            {(page?.items ?? []).map((person) => (
              <li key={person.id}>
                <ListRow
                  icon={<Avatar size={FACE} {...faceOf(person)} />}
                  title={person.name}
                  subtitle={roleName(person.role)}
                  onClick={() => {
                    onClose();
                    actAs(person.id);
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </ReadFrame>
    </div>
  );
}
