'use client';
import { useMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { useToast } from '@raylinea/ui';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { dropTyped, keepTyped, readTyped } from '../../../lib/typed';

/** What came back since the app was loaded: to go to a page and back again is no news. */
const told = new Set<string>();

/**
 * What was typed here before the page went away comes back with `give`, and the answer keeps what is typed
 * now. Without a `name` nothing is kept. `null` forgets it: it is saved, or the person left it behind. Given
 * after the first drawing, since the server that drew the page knows nothing of this device.
 */
export function useKept(
  name: string | undefined,
  give: (before: unknown) => void,
): (typed: unknown) => void {
  const t = useT();
  const { say } = useToast();
  const me = useMe();
  const memberId = me.kind === 'ready' ? me.value?.member?.id : undefined;
  const place = useMemo(
    () => (name === undefined || memberId === undefined ? null : { memberId, name }),
    [name, memberId],
  );
  const giveNow = useRef(give);
  useLayoutEffect(() => {
    giveNow.current = give;
  });
  useLayoutEffect(() => {
    const before = place === null ? null : readTyped(place);
    if (place === null || before === null) return;
    giveNow.current(before);
    if (told.has(place.name)) return;
    told.add(place.name);
    say({ id: place.name, tone: 'info', title: t('save.typedBack') });
  }, [place, say, t]);
  return (typed) => {
    if (place === null) return;
    if (typed === null) dropTyped(place);
    else keepTyped(place, typed);
  };
}
