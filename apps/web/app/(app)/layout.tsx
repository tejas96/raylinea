import { type ReactNode, Suspense } from 'react';
import { WriteOver } from '../../features/help/write';
import { LeadOver } from '../../features/leads/new';
import { RecoveryOver } from '../../features/me/login';
import { AddressOver } from '../../features/settings/company';
import { InviteOver } from '../../features/settings/team';
import { MapTiles } from '../../features/shared';
import { Frame } from '../../features/shell';
import { TaskCorner } from '../../features/tasks/corner';
import { webEnv } from '../../lib/env';
import { firstPage } from '../../lib/first-page';

export default async function FrameLayout({ children }: { children: ReactNode }) {
  const { isMenuFolded, menuLook } = await firstPage();
  return (
    <Suspense>
      <Frame isFolded={isMenuFolded} menuLook={menuLook}>
        <MapTiles from={webEnv.MAP_TILE_URL}>{children}</MapTiles>
        <TaskCorner />
        <InviteOver />
        <AddressOver />
        <RecoveryOver />
        <WriteOver />
        <LeadOver />
      </Frame>
    </Suspense>
  );
}
