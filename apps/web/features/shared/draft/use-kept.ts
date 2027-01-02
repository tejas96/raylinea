'use client';
import { useMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { useToast } from '@raylinea/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { dropTyped, keepTyped, readTyped } from '../../../lib/typed';

/** What came back since the app was loaded: to go to a page and back again is no news. */
const told = new Set<string>();

/**
 * What was typed here before the page went away, and the way to keep what is typed now. Without a `name`
 * nothing is kept. `keep(null)` forgets it: it is saved, or the person left it behind.
 */
export function useKept<T>(name: string | undefined): {
  readonly before: T | null;
  readonly keep: (typed: T | null) => void;
} {
  const t = useT();
  const toast = useToast();
  const me = useMe();
  const memberId = me.kind === 'ready' ? me.value?.member?.id : undefined;
  const place = useMemo(
    () => (name === undefined || memberId === undefined ? null : { memberId, name }),
    [name, memberId],
  );
  const [before] = useState(() => (place === null ? null : (readTyped(place) as T | null)));
  const { say } = toast;
  useEffect(() => {
    if (before === null || name === undefined || told.has(name)) return;
    told.add(name);
    say({ id: name, tone: 'info', title: t('save.typedBack') });
  }, [before, name, say, t]);
  const keep = useCallback(
    (typed: T | null) => {
      if (place === null) return;
      if (typed === null) dropTyped(place);
      else keepTyped(place, typed);
    },
    [place],
  );
  return { before, keep };
}
