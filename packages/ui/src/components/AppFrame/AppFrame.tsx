import { useT } from '@raylinea/i18n/react';
import { useId, useState } from 'react';
import { useOverlay } from '../../primitives/use-overlay';
import { cn } from '../../shadcn/cn';
import { Drawer, DrawerContent } from '../../shadcn/drawer';
import { Sidebar } from '../../shadcn/sidebar';
import { useDesktopShell } from '../AppShell/use-desktop-shell';
import type { MenuItem } from '../Menu';
import type { AppFrameProps, SideMenuProps } from './AppFrame.types';
import { SideMenu } from './SideMenu';
import { TopBar } from './TopBar';

/**
 * The frame round every page: shadcn's sidebar beside it, or over it where the window has no room for
 * both. Beside the menu the page is a white card on the menu's grey, and the window scrolls it.
 */
export function AppFrame({ menu, bar, folded, onFolded, children }: AppFrameProps) {
  const t = useT();
  const page = useId();
  const wide = useDesktopShell();
  const [out, setOut] = useState(false);
  // A window made wide has the menu beside the page, so the one over it does not wait to come back.
  if (wide === true && out) setOut(false);
  if (wide === null) return null;
  const button = wide
    ? {
        label: folded ? t('frame.unfoldMenu') : t('frame.foldMenu'),
        open: !folded,
        onPress: () => onFolded(!folded),
      }
    : { label: t('frame.openMenu'), open: out, onPress: () => setOut(true) };
  return (
    <div className="flex min-h-dvh bg-sidebar">
      <a
        href={`#${page}`}
        className="absolute start-2 top-2 z-skip -translate-y-16 rounded-md bg-card px-4 py-2 text-sm font-medium text-foreground no-underline shadow-md focus-visible:translate-y-0"
      >
        {t('frame.skip')}
      </a>
      {wide ? (
        <Sidebar
          open={!folded}
          onOpenChange={(open) => onFolded(!open)}
          className="sticky top-0 h-dvh"
          scheme={menu.look === 'dark' ? 'dark' : undefined}
        >
          <SideMenu {...menu} folded={folded} label={t('frame.menu')} />
        </Sidebar>
      ) : (
        <MenuOver menu={menu} open={out} onClose={() => setOut(false)} />
      )}
      <div className={cn('rl-page flex min-w-0 flex-1 flex-col', wide && 'pe-2 pb-2')}>
        <TopBar bar={bar} menu={button} wide={wide} />
        <main
          id={page}
          tabIndex={-1}
          className={cn(
            'flex min-w-0 flex-1 scroll-mt-18 flex-col bg-card px-page-narrow pt-6 pb-[max(var(--sp-12),env(safe-area-inset-bottom))] outline-none! md:px-page',
            wide && 'rounded-b-page border border-t-0 border-solid border-border shadow-xs',
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

interface MenuOverProps {
  menu: SideMenuProps;
  open: boolean;
  onClose: () => void;
}

/** The menu over a narrow page. All that is pressed in it, a press outside and a swipe put it away. */
function MenuOver({ menu, open, onClose }: MenuOverProps) {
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
