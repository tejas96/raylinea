'use client';
import { type StudioHost, StudioHostProvider, studioPaths } from '@raylinea/studio/host';
import type { ReactNode } from 'react';
import { GOOGLE_MAPS_KEY } from '../../lib/env';

/** Outside the component: its identity never changes, so no screen under it is drawn again for it. */
const HOST: StudioHost = {
  paths: studioPaths('/settings/branding'),
  product: null,
  mapsKey: GOOGLE_MAPS_KEY,
};

/** This app as the studio's host. A lead, a project or a bill is a page of the product, so none has an address here. */
export function StudioHostMount({ children }: { children: ReactNode }) {
  return <StudioHostProvider value={HOST}>{children}</StudioHostProvider>;
}
