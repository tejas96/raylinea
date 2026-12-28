'use client';
import type { ShownHouse3d } from '@raylinea/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';

/** The device can draw the 3D, and unzip its file. An old browser cannot: it is never offered what would not open. */
function canDraw(): boolean {
  if (!('DecompressionStream' in window)) return false;
  const graphics = document.createElement('canvas').getContext('webgl2');
  // A device holds a few of these at a time: this one is given back at once.
  graphics?.getExtension('WEBGL_lose_context')?.loseContext();
  return graphics !== null;
}

export interface House3dView {
  readonly open: boolean;
  /** `null`: there is no 3D, or the device cannot draw it. It is asked after the page is drawn. */
  readonly show: (() => void) | null;
  readonly hide: () => void;
  /** The same for the hours of the sun; `null` too once the 3D could not be shown: the page has pictures of them. */
  readonly showHours: (() => void) | null;
  readonly onFailed: () => void;
}

/**
 * The house in 3D over the page. It is a step of the browser's own history, so a phone's Back closes it and leaves the
 * customer on their proposal.
 */
export function useHouse3dView(house: ShownHouse3d | undefined, ask: () => void): House3dView {
  const there = house?.shown === true && house.files !== null;
  const [able, setAble] = useState(false);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  /** It stands on a step of its own in the history, which is given back once. */
  const stepped = useRef(false);
  useEffect(() => {
    if (there) setAble(canDraw());
  }, [there]);
  useEffect(() => {
    if (!open) return;
    const back = () => {
      stepped.current = false;
      setOpen(false);
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [open]);
  const show = useCallback(() => {
    ask();
    window.history.pushState(null, '');
    stepped.current = true;
    setOpen(true);
  }, [ask]);
  const hide = useCallback(() => {
    if (!stepped.current) return;
    stepped.current = false;
    window.history.back();
  }, []);
  // The page was read again and has no 3D any more: it closes as by hand.
  useEffect(() => {
    if (open && !there) hide();
  }, [open, there, hide]);
  const shown = there && able ? show : null;
  return {
    open: open && there,
    show: shown,
    showHours: failed ? null : shown,
    hide,
    onFailed: useCallback(() => setFailed(true), []),
  };
}
