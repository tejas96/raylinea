'use client';
import { useT } from '@raylinea/i18n/react';
import { ConfirmDialog } from '@raylinea/ui';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type HeldPart, type LeaveAct, LeaveContext } from './leave-context';
import { useBackGuard } from './use-back-guard';

/** What a way out would lose. */
const unsaved = (parts: ReadonlyMap<string, HeldPart>) =>
  [...parts].filter(([, { isKept }]) => isKept !== true);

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
  const [isTyped, setTyped] = useState(false);
  const [waiting, setWaiting] = useState<{ readonly act: LeaveAct } | null>(null);
  const parts = useRef(new Map<string, HeldPart>());
  const isLeaving = useRef(false);

  const count = useCallback(() => {
    setHeld(unsaved(parts.current).length > 0);
    setTyped(parts.current.size > 0);
  }, []);
  const hold = useCallback(
    (name: string, held: HeldPart | null) => {
      if (held === null) parts.current.delete(name);
      else parts.current.set(name, held);
      count();
    },
    [count],
  );
  const letGo = useCallback(() => {
    for (const [name] of unsaved(parts.current)) parts.current.delete(name);
    count();
  }, [count]);
  const leave = useCallback(
    (act: LeaveAct, isAlreadySaved = false) => {
      if (isAlreadySaved) letGo();
      const held = unsaved(parts.current).map(([, part]) => part);
      if (held.length === 0) {
        void act();
        return;
      }
      void isAllSaved(held).then((isSaved) => {
        if (isSaved) void act();
        else setWaiting({ act });
      });
    },
    [letGo],
  );
  /** The person gives up what is not saved. When the way out fails, they are still here, and so is the text. */
  const leaveIt = async (act: LeaveAct): Promise<void> => {
    const left = unsaved(parts.current);
    isLeaving.current = true;
    const isDone = await act();
    isLeaving.current = false;
    if (isDone === false) return;
    for (const [, { drop }] of left) drop?.();
    letGo();
  };
  useBackGuard(isHeld, leave);

  useEffect(() => {
    if (!isHeld) return;
    // The browser asks in its own words; a page cannot choose them.
    const onClose = (event: BeforeUnloadEvent) => {
      if (unsaved(parts.current).length > 0 && !isLeaving.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', onClose);
    return () => window.removeEventListener('beforeunload', onClose);
  }, [isHeld]);

  const guard = useMemo(() => ({ hold, leave, isHeld, isTyped }), [hold, leave, isHeld, isTyped]);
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
          setWaiting(null);
          if (waiting !== null) void leaveIt(waiting.act);
        }}
      />
    </LeaveContext.Provider>
  );
}
