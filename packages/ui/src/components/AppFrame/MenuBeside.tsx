import { useT } from '@raylinea/i18n/react';
import { Sidebar } from '../../shadcn/sidebar';
import type { MenuBesideProps } from './AppFrame.types';
import { SideMenu } from './SideMenu';

/** The menu beside a wide page, which stays as the page scrolls. */
export function MenuBeside({ menu, folded, onFolded }: MenuBesideProps) {
  const t = useT();
  return (
    <Sidebar
      open={!folded}
      onOpenChange={(open) => onFolded(!open)}
      className="sticky top-0 h-dvh"
      scheme={menu.look === 'dark' ? 'dark' : undefined}
    >
      <SideMenu {...menu} folded={folded} label={t('frame.menu')} />
    </Sidebar>
  );
}
