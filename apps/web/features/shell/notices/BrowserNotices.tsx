'use client';
import { useFreshNotices, useKnownMe } from '@raylinea/data/react';
import { useEffect, useRef } from 'react';
import { addressOf, useGo } from '../../shared';
import { useNoticeFace } from './notice-words';

const isAllowed = () => 'Notification' in window && Notification.permission === 'granted';

/**
 * Tells on the device what came while the person is in another window. It works as long as the app is
 * open in one; with two open the device shows each notice once, by its `tag`.
 */
export function BrowserNotices() {
  const go = useGo();
  const face = useNoticeFace();
  const wanted = useKnownMe()?.member?.browserNotices ?? [];
  const isOn = wanted.length > 0;
  const fresh = useFreshNotices({ enabled: isOn });
  /** What was there when the page opened is no news. */
  const told = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (fresh.kind !== 'ready') return;
    const isFirst = told.current === null;
    const known = told.current ?? new Set<string>();
    told.current = known;
    for (const notice of fresh.value) {
      const isNew = !known.has(notice.id);
      known.add(notice.id);
      if (isFirst || !isNew || !wanted.includes(notice.kind) || !isAllowed()) continue;
      const shown = new Notification(face(notice).title, { tag: notice.id });
      shown.onclick = () => {
        window.focus();
        shown.close();
        const address = addressOf(notice.subject.kind, notice.subject.id);
        if (address !== null) go(address);
      };
    }
  }, [fresh, wanted, face, go]);
  return null;
}
