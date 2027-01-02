'use client';
import type { NamedLogEntry } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { CompareTable, SettingRow, SidePanel, Text } from '@raylinea/ui';
import { useState } from 'react';
import { AppLink, addressOf, useDeviceName, useLogWords, useMoment } from '../../shared';

/** One line of the log in full: the old value beside the new one, and from where it was done. */
export function LogEntryPanel({
  entry,
  onClose,
}: {
  readonly entry: NamedLogEntry | null;
  readonly onClose: () => void;
}) {
  const { sentenceOf } = useLogWords();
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
  const { exactOf } = useMoment();
  const nameOf = useDeviceName();
  const { personOf, roleOf, changesOf, detailOf, recordOf, kindOf } = useLogWords();
  const changes = changesOf(entry.changes);
  const { subject, actor, at, address, device, requestId } = entry;
  const record = recordOf(entry);
  const detail = detailOf(entry);
  const { action, area } = kindOf(entry.type);
  const href = addressOf(subject.kind, subject.id);
  const facts = [
    ...(action === null ? [] : [{ name: t('log.action'), about: action }]),
    ...(area === null ? [] : [{ name: t('log.area'), about: area }]),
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
      about: exactOf(at),
    },
    ...(device === null ? [] : [{ name: t('log.device'), about: nameOf(device) }]),
    ...(address === null ? [] : [{ name: t('log.address'), about: address }]),
    // By this the people who run the app find the same moment in their own records.
    ...(requestId === null ? [] : [{ name: t('log.request'), about: requestId }]),
  ];
  return (
    <div className="flex flex-col gap-(--sp-6)">
      {detail === null ? null : <Text>{detail}</Text>}
      {changes.length === 0 ? (
        detail === null ? (
          <Text color="secondary">{t('log.noChange')}</Text>
        ) : null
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
