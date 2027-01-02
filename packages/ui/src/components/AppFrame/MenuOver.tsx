import { useT } from '@raylinea/i18n/react';
import { useOverlay } from '../../primitives/use-overlay';
import { Drawer, DrawerContent } from '../../shadcn/drawer';
import { Sidebar } from '../../shadcn/sidebar';
import type { MenuItem } from '../Menu';
import type { SideMenuProps } from './AppFrame.types';
import { SideMenu } from './SideMenu';

interface MenuOverProps {
  menu: SideMenuProps;
  open: boolean;
  onClose: () => void;
}

/** The menu over a narrow page. All that is pressed in it, a press outside and a swipe put it away. */
export function MenuOver({ menu, open, onClose }: MenuOverProps) {
  const t = useT();
  const closing = (items: readonly MenuItem[]) =>
    items.map((item) => ({
      ...item,
      onSelect: () => {
        onClose();
        item.onSelect?.();
      },
    }));
  const { account, company } = menu;
  return (
    <Drawer {...useOverlay(open, onClose)} swipeDirection="left">
      <DrawerContent side="left" aria-label={t('frame.menu')}>
        <Sidebar
          open
          onOpenChange={onClose}
          className="h-full flex-1"
          scheme={menu.look === 'dark' ? 'dark' : undefined}
        >
          <SideMenu
            {...menu}
            account={{ ...account, acts: closing(account.acts) }}
            company={
              company.menu === undefined
                ? company
                : { ...company, menu: { ...company.menu, items: closing(company.menu.items) } }
            }
            folded={false}
            label={t('frame.menu')}
            close={{ label: t('frame.closeMenu'), onPress: onClose }}
            onNavigate={(item) => {
              onClose();
              menu.onNavigate(item);
            }}
          />
        </Sidebar>
      </DrawerContent>
    </Drawer>
  );
}
