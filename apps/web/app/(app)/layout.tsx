import { type ReactNode, Suspense } from 'react';
import { Frame } from '../../features/shell';
import { firstPage } from '../../lib/first-page';

export default async function FrameLayout({ children }: { children: ReactNode }) {
  const { isMenuFolded } = await firstPage();
  return (
    <Suspense>
      <Frame isFolded={isMenuFolded}>{children}</Frame>
    </Suspense>
  );
}
