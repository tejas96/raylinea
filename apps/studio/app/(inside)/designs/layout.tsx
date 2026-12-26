import type { ReactNode } from 'react';
import { DesignsHost } from '../../../features/designs';

/** Every page under /designs — routing only; what the studio needs of this app is the host's. */
export default function DesignsLayout({ children }: { children: ReactNode }) {
  return <DesignsHost>{children}</DesignsHost>;
}
