'use client';
import type { Task } from '@raylinea/contracts';
import { useMember } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, ShellGlyph } from '@raylinea/ui';
import { useChat, useDue } from '../../shared';

/** The giver tells the other person in the chat that both have open all day: what, when, and the link. */
export function TellPerson({ task: { id, title, dueOn, dueTime, assignee } }: { task: Task }) {
  const t = useT();
  const due = useDue();
  const chat = useChat();
  const member = useMember(assignee.id);
  const phone = member.kind === 'ready' ? member.value.phoneE164 : null;
  const said = dueOn === null ? t('task.noDay') : due(dueOn, dueTime).said;
  const link = `${location.origin}/tasks/${id}`;
  return (
    <div>
      <Button
        size="sm"
        variant="secondary"
        icon={<ShellGlyph name="chat" size="sm" tone="current" />}
        onClick={() => chat(phone, t('task.chatText', { title, said, link }))}
      >
        {t('task.chat')}
      </Button>
    </div>
  );
}
