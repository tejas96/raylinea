import type { ReactNode } from 'react';
import type { PortalHostProps } from './Portal.types';

/**
 * No-op on web — createPortal needs no host. Exported so the app root mounts ONE
 * PortalHost.
 */
export function PortalHost({ children }: PortalHostProps): ReactNode {
  return children;
}
