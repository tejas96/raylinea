'use client';
import { useT } from '@raylinea/i18n/react';
import { ConfirmDialog } from '@raylinea/ui';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LeaveContext } from './leave-context';
import { useBackGuard } from './use-back-guard';

const NOTHING: ReadonlySet<string> = new Set();

/**
 * Nothing that somebody typed is lost by a wrong press: a link, Back, another company, a new release and
 * closing the window all ask first while something is not saved.
 */
export function LeaveProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const [parts, setParts] = useState(NOTHING);
  const [waiting, setWaiting] = useState<{ readonly act: () => void } | null>(null);
  const isHeld = parts.size > 0;
  const held = useRef(false);

  const hold = useCallback((part: string, isPartHeld: boolean) => {
    setParts((before) => {
      if (before.has(part) === isPartHeld) return before;
      const next = new Set(before);
      if (isPartHeld) next.add(part);
      else next.delete(part);
      held.current = next.size > 0;
      return next;
    });
  }, []);
  const leave = useCallback((act: () => void) => {
    if (held.current) setWaiting({ act });
    else act();
  }, []);
  useBackGuard(isHeld, leave);

  useEffect(() => {
    if (!isHeld) return;
    // The browser asks in its own words; a page cannot choose them.
    const onClose = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onClose);
    return () => window.removeEventListener('beforeunload', onClose);
  }, [isHeld]);

  const guard = useMemo(() => ({ hold, leave }), [hold, leave]);
  return (
    <LeaveContext.Provider value={guard}>
      {children}
      <ConfirmDialog
        open={waiting !== null}
        title={t('save.leave')}
        body={t('save.leaveWhat')}
        confirm={t('save.leaveNow')}
        cancel={t('save.stay')}
        onCancel={() => setWaiting(null)}
        onConfirm={() => {
          held.current = false;
          setParts(NOTHING);
          setWaiting(null);
          waiting?.act();
        }}
      />
    </LeaveContext.Provider>
  );
}
