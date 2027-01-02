'use client';
import type { NamedLogEntry } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { CompareTable, SettingRow, SidePanel, Text, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import {
  AppLink,
  addressOf,
  useChangeWords,
  useDeviceName,
  useEventWords,
  useRecordName,
} from '../../shared';

/** One line of the log in full: the old value beside the new one, and from where it was done. */
export function LogEntryPanel({
  entry,
  onClose,
}: {
  readonly entry: NamedLogEntry | null;
  readonly onClose: () => void;
}) {
  const { sentenceOf } = useEventWords();
  const [last, setLast] = useState(entry);
  // The last one stays drawn while the panel goes out.
  if (entry !== null && entry !== last) setLast(entry);
  if (last === null) return null;
  return (
    <SidePanel open={entry !== null} onClose={onClose} title={sentenceOf(last.type)}>
      <Entry entry={last} />
    </SidePanel>
  );
}

function Entry({ entry }: { entry: NamedLogEntry }) {
  const t = useT();
  const format = useFormat();
  const nameOf = useDeviceName();
  const { personOf, roleOf } = useEventWords();
  const changes = useChangeWords()(entry.changes);
  const { subject, actor, at, address, device } = entry;
  const record = useRecordName()(subject);
  const href = addressOf(subject.kind, subject.id);
  const facts = [
    {
      name: t('log.record'),
      about:
        href === null || record === null ? (
          (record ?? t('log.noName'))
        ) : (
          <AppLink href={href}>{record}</AppLink>
        ),
    },
    { name: t('log.who'), about: personOf(entry) },
    ...(actor.role === null ? [] : [{ name: t('log.roleThen'), about: roleOf(actor.role) }]),
    {
      name: t('log.when'),
      about: t('log.at', { day: format.date(at), time: format.clockAt(at) }),
    },
    ...(device === null ? [] : [{ name: t('log.device'), about: nameOf(device) }]),
    ...(address === null ? [] : [{ name: t('log.address'), about: address }]),
  ];
  return (
    <div className="flex flex-col gap-(--sp-6)">
      {changes.length === 0 ? (
        <Text color="secondary">{t('log.noChange')}</Text>
      ) : (
        <CompareTable
          label={t('log.changes')}
          before={t('log.before')}
          after={t('log.after')}
          lines={changes.map(({ key, field, from, to }) => ({ key, name: field, from, to }))}
        />
      )}
      <div>
        {facts.map(({ name, about }) => (
          <SettingRow key={name} name={name} about={about} />
        ))}
      </div>
    </div>
  );
}
