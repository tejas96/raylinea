'use client';
import type { DesignDetail } from '@raylinea/contracts';
import { useCallback, useRef, useState } from 'react';
import { useStableMoves } from './stable-moves';
import { type SupplySaving, type SupplyTold, useSupplySave } from './use-supply-save';

const NOTHING_AFTER = () => {};

/**
 * What is told of the site's supply beside the papers that say it: it stands here from the moment it is told until
 * the site has it. One that could not be saved is sent again by whoever needs it kept, and never taken as saved.
 */
export function useSupplyTold(
  designId: string,
  detail: DesignDetail | null,
): {
  /** What the site has not yet: on its way, or not saved; `null`: nothing. */
  readonly told: SupplyTold | null;
  readonly saving: SupplySaving;
  readonly tell: (what: SupplyTold) => void;
  /** Whether the site has all that was told, once a save that is out has its answer. */
  readonly keep: () => Promise<boolean>;
  /** Whether it has all of it now. */
  readonly isKept: () => boolean;
  /** What was told and is not saved is dropped, with the word that it is not. */
  readonly drop: () => void;
} {
  const { send, pending, failure, forget } = useSupplySave(designId, detail, NOTHING_AFTER);
  const [told, setTold] = useState<SupplyTold | null>(null);
  const last = useRef<SupplyTold | null>(null);
  const going = useRef<Promise<boolean> | null>(null);
  const hold = useCallback((what: SupplyTold | null) => {
    last.current = what;
    setTold(what);
  }, []);
  const sendAll = async (first: SupplyTold) => {
    let hasLanded = true;
    // What is told while a save is out goes with the next one.
    for (let what: SupplyTold | null = first; what !== null && hasLanded; what = last.current) {
      hasLanded = await send(what);
      if (hasLanded && last.current === what) hold(null);
    }
    going.current = null;
    return hasLanded;
  };
  const keep = () => {
    if (going.current !== null) return going.current;
    const what = last.current;
    if (what === null) return Promise.resolve(true);
    going.current = sendAll(what);
    return going.current;
  };
  const moves = useStableMoves({
    tell: (what: SupplyTold) => {
      hold({ ...last.current, ...what });
      void keep();
    },
    keep,
    isKept: () => last.current === null,
    drop: () => {
      hold(null);
      forget();
    },
  });
  return { told, saving: { pending, failure }, ...moves };
}
