import { LeaveGuardProvider } from '@raylinea/ui/web';
import { type ReactNode, Suspense } from 'react';
import { ProductFrame, StudioGate, StudioHostMount } from '../../features/frame';

/**
 * Every page a product opens for one of its people. The line to that product, the gate and the studio's
 * host are mounted once here, over both groups under it: `(studio)` draws alone, `(page)` in the plain
 * frame. The line stands outside the gate: a product may close a page that did not open, too.
 */
export default function InsideLayout({ children }: { children: ReactNode }) {
  return (
    <LeaveGuardProvider>
      <Suspense>
        <ProductFrame />
      </Suspense>
      <StudioGate>
        <StudioHostMount>{children}</StudioHostMount>
      </StudioGate>
    </LeaveGuardProvider>
  );
}
