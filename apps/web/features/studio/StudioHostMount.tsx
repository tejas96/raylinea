'use client';
import { type StudioHost, StudioHostProvider } from '@raylinea/studio/host';
import type { ReactNode } from 'react';
import { GOOGLE_MAPS_KEY } from '../../lib/env';
import {
  DOOR_PATH,
  designPath,
  designResultPath,
  designSitePath,
  leadPath,
  leadWonPath,
  projectPath,
  proposalBuilderPath,
  proposalDocumentPath,
  proposalLinksPath,
  proposalPath,
  proposalVersionsPath,
  settingsRowPath,
} from '../shell';

/** Outside the component: its identity never changes, so no screen under it is drawn again for it. */
const HOST: StudioHost = {
  paths: {
    home: '/',
    leads: DOOR_PATH.leads,
    lead: leadPath,
    leadWon: leadWonPath,
    project: projectPath,
    design: designPath,
    designResult: designResultPath,
    designSite: designSitePath,
    proposals: DOOR_PATH.proposals,
    proposal: proposalPath,
    proposalBuilder: proposalBuilderPath,
    proposalDocument: proposalDocumentPath,
    proposalVersions: proposalVersionsPath,
    proposalLinks: proposalLinksPath,
    settings: DOOR_PATH.more,
    settingsRow: settingsRowPath,
  },
  mapsKey: GOOGLE_MAPS_KEY,
};

/** This app as the studio's host: `@raylinea/studio`'s screens take their addresses from here. */
export function StudioHostMount({ children }: { children: ReactNode }) {
  return <StudioHostProvider value={HOST}>{children}</StudioHostProvider>;
}
