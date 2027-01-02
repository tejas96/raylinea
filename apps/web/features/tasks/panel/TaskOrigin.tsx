'use client';
import type { Task } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { Text } from '@raylinea/ui';
import { AppLink, addressOf } from '../../shared';

/** The record that a to-do belongs to, where it belongs to one. */
export function TaskOrigin({ task: { subject } }: { task: Task }) {
  const t = useT();
  if (subject === null) return null;
  if (subject.label === null) return <Text color="secondary">{t('task.hiddenSubject')}</Text>;
  const address = addressOf(subject.kind, subject.id);
  return address === null ? null : (
    <span className="text-sm">
      <AppLink href={address}>{subject.label}</AppLink>
    </span>
  );
}
