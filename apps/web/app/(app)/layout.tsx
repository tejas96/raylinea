import { type ReactNode, Suspense } from 'react';
import { InviteOver } from '../../features/settings/team';
import { Frame } from '../../features/shell';
import { TaskCorner } from '../../features/tasks/corner';
import { firstPage } from '../../lib/first-page';

export default async function FrameLayout({ children }: { children: ReactNode }) {
  const { isMenuFolded, menuLook } = await firstPage();
  return (
    <Suspense>
      <Frame isFolded={isMenuFolded} menuLook={menuLook}>
        {children}
        <TaskCorner />
        <InviteOver />
      </Frame>
    </Suspense>
  );
}
