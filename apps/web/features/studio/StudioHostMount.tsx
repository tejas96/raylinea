'use client';
import { SETTINGS_SEGMENT } from '@raylinea/domain';
import { type StudioHost, StudioHostProvider, studioPaths } from '@raylinea/studio/host';
import type { ReactNode } from 'react';
import { GOOGLE_MAPS_KEY } from '../../lib/env';
import { DOOR_PATH, leadPath, leadWonPath, projectPath, settingsRowPath } from '../shell';

/** Outside the component: its identity never changes, so no screen under it is drawn again for it. */
const HOST: StudioHost = {
  paths: studioPaths(settingsRowPath(SETTINGS_SEGMENT.branding)),
  product: {
    home: '/',
    leads: DOOR_PATH.leads,
    lead: leadPath,
    leadWon: leadWonPath,
    project: projectPath,
    settings: DOOR_PATH.more,
    companyProfile: settingsRowPath(SETTINGS_SEGMENT.company_profile),
    billing: settingsRowPath(SETTINGS_SEGMENT.billing),
  },
  mapsKey: GOOGLE_MAPS_KEY,
};

/** This app as the studio's host: `@raylinea/studio`'s screens take their addresses from here. */
export function StudioHostMount({ children }: { children: ReactNode }) {
  return <StudioHostProvider value={HOST}>{children}</StudioHostProvider>;
}
