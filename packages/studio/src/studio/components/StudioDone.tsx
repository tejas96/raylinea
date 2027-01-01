'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { Button } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { useDoneKeeps } from '../hooks/use-done-keeps';

/** The blue *Done* of a sheet or card with numbers: it keeps the one being typed, and waits where that is refused. */
export function StudioDone({
  label,
  icon,
  onDone,
}: {
  label: TranslatedText;
  icon?: ReactNode;
  onDone: () => void;
}) {
  const done = useDoneKeeps(onDone);
  return (
    <Button variant="primary" size="md" onClick={done} icon={icon}>
      {label}
    </Button>
  );
}
