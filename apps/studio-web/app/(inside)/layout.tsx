import { LeaveGuardProvider } from '@raylinea/ui/web';
import type { ReactNode } from 'react';
import { StudioGate, StudioHostMount } from '../../features/frame';

/**
 * Every page a product opens for one of its people. The gate, the studio's host and the leave question
 * are mounted once here, over both groups under it: `(studio)` draws alone, `(page)` in the plain frame.
 */
export default function InsideLayout({ children }: { children: ReactNode }) {
  return (
    <StudioGate>
      <StudioHostMount>
        <LeaveGuardProvider>{children}</LeaveGuardProvider>
      </StudioHostMount>
    </StudioGate>
  );
}
