'use client';
import { useT } from '@raylinea/i18n/react';
import { ConfirmDialog } from '@raylinea/ui';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type HeldPart, LeaveContext } from './leave-context';
import { useBackGuard } from './use-back-guard';

/** Saves every part that can save itself. Answers whether nothing is left that would be lost. */
async function isAllSaved(parts: readonly HeldPart[]): Promise<boolean> {
  if (parts.some(({ save }) => save === undefined)) return false;
  const answers = await Promise.all(parts.map(async ({ save }) => (await save?.()) ?? false));
  return answers.every(Boolean);
}

/**
 * Nothing that somebody typed is lost by a wrong press: a link, Back, another company, a new release and
 * closing the window all ask first while something is not saved.
 */
export function LeaveProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const [isHeld, setHeld] = useState(false);
  const [waiting, setWaiting] = useState<{ readonly act: () => void } | null>(null);
  const parts = useRef(new Map<string, HeldPart>());

  const hold = useCallback((name: string, held: HeldPart | null) => {
    if (held === null) parts.current.delete(name);
    else parts.current.set(name, held);
    setHeld(parts.current.size > 0);
  }, []);
  const leave = useCallback((act: () => void, isAlreadySaved = false) => {
    if (isAlreadySaved) {
      parts.current.clear();
      setHeld(false);
    }
    const held = [...parts.current.values()];
    if (held.length === 0) {
      act();
      return;
    }
    void isAllSaved(held).then((isSaved) => {
      if (isSaved) act();
      else setWaiting({ act });
    });
  }, []);
  useBackGuard(isHeld, leave);

  useEffect(() => {
    if (!isHeld) return;
    // The browser asks in its own words; a page cannot choose them.
    const onClose = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onClose);
    return () => window.removeEventListener('beforeunload', onClose);
  }, [isHeld]);

  const guard = useMemo(() => ({ hold, leave, isHeld }), [hold, leave, isHeld]);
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
          for (const { drop } of parts.current.values()) drop?.();
          parts.current.clear();
          setHeld(false);
          setWaiting(null);
          waiting?.act();
        }}
      />
    </LeaveContext.Provider>
  );
}
