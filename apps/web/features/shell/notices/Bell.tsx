'use client';
import { useUnread } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { NoticeBell } from '@raylinea/ui';

/** The bell in the bar: how much came since, and the way to all of it. */
export function Bell({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  const unread = useUnread();
  const count = unread.kind === 'ready' ? unread.value.count : 0;
  return <NoticeBell label={t('notices.openWith', { count })} count={count} onPress={onOpen} />;
}
