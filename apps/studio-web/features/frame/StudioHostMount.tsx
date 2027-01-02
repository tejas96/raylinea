'use client';
import { FRAME_BRIDGE_VERSION, type FrameExit } from '@raylinea/contracts';
import {
  followProductSetup,
  productSetup,
  type StudioHost,
  StudioHostProvider,
  sayToProduct,
  studioPaths,
} from '@raylinea/studio/host';
import { type ReactNode, useSyncExternalStore } from 'react';
import { GOOGLE_MAPS_KEY } from '../../lib/env';

/*
 * Outside the component: their identity never changes, so no screen under one is drawn again for it. A
 * lead, a project or a bill is a page of the product, so none has an address here.
 */
const ALONE: StudioHost = {
  paths: studioPaths,
  product: null,
  leave: null,
  mapsKey: GOOGLE_MAPS_KEY,
};
const IN_A_PRODUCT: StudioHost = {
  ...ALONE,
  leave: (exit: FrameExit) => sayToProduct({ v: FRAME_BRIDGE_VERSION, kind: 'exit', ...exit }),
};

const exits = () => productSetup().exits;
const noExits = () => false;

/** This app as the studio's host: a way out leads to the product around the page, where that takes the person. */
export function StudioHostMount({ children }: { children: ReactNode }) {
  const taken = useSyncExternalStore(followProductSetup, exits, noExits);
  return <StudioHostProvider value={taken ? IN_A_PRODUCT : ALONE}>{children}</StudioHostProvider>;
}
