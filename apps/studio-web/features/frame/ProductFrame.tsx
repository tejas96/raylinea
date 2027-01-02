'use client';
import { FRAME_BRIDGE_VERSION } from '@raylinea/contracts';
import {
  answerLeaveAsks,
  followProductSetup,
  productTold,
  sayToProduct,
} from '@raylinea/studio/host';
import { useLeaveHold } from '@raylinea/ui/web';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';

const untold = () => false;

/** Tells the product around the page which page is open, and answers it when it wants to close the page. */
export function ProductFrame() {
  const path = usePathname();
  const search = useSearchParams().toString();
  const holdOf = useLeaveHold();
  const told = useSyncExternalStore(followProductSetup, productTold, untold);
  useEffect(() => {
    // The product shows the page at this word, so it waits until the page has the product's colours.
    if (!told) return;
    const page = search === '' ? path : `${path}?${search}`;
    sayToProduct({ v: FRAME_BRIDGE_VERSION, kind: 'page', path: page });
  }, [told, path, search]);
  useEffect(() => answerLeaveAsks(holdOf), [holdOf]);
  return null;
}
