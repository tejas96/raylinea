import type { ReactNode } from 'react';

/** The layer portals land in. Mount ONE at the app root (above navigation). */
export interface PortalHostProps {
  children?: ReactNode;
}
