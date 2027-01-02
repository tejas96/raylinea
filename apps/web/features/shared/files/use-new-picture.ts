'use client';
import type { Action, ActionAnswer } from '@raylinea/data/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { useSayFailure } from '../use-say-failure';

interface NewPictureInput {
  readonly change: Pick<Action<never>, 'clear'>;
  /** Puts the picture in, or with `null` takes the old one away. */
  readonly set: (fileId: string | null) => Promise<ActionAnswer<unknown>>;
  readonly onDone: (fileId: string | null) => void;
}

/** A photo or a logo is sent first, then looked at, and only then used. */
export function useNewPicture({ change, set, onDone }: NewPictureInput) {
  const sayFailure = useSayFailure();
  const [isOpen, setOpen] = useState(false);
  /** Sent, and not used yet. */
  const [next, setNext] = useState<string | null>(null);
  const isOpenNow = useRef(isOpen);
  useLayoutEffect(() => {
    isOpenNow.current = isOpen;
  });
  const turn = (isOpening: boolean) => {
    setOpen(isOpening);
    setNext(null);
    change.clear();
  };
  const use = async (fileId: string | null): Promise<void> => {
    const answer = await set(fileId);
    if (answer.kind === 'done') {
      turn(false);
      onDone(fileId);
    }
    // The open dialog says it itself.
    if (!isOpenNow.current) sayFailure(answer);
  };
  return {
    isOpen,
    next,
    setNext,
    open: () => turn(true),
    close: () => turn(false),
    use: (fileId: string | null) => void use(fileId),
  };
}
