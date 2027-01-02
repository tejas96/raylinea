import { SidebarButton } from '../../shadcn/sidebar';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Avatar } from '../Avatar/Avatar';
import { Menu } from '../Menu/Menu';
import type { SideMenuAccount as Account } from './AppFrame.types';

/** The person's line at the menu's foot: their name, and a list of what is theirs. */
export function SideMenuAccount({ account }: { account: Account }) {
  const { name, line, hue, photo, acts, label } = account;
  return (
    <Menu
      items={acts}
      label={label}
      align="start"
      trigger={(opener) => (
        <SidebarButton {...opener} className="h-12 gap-2.5 px-1.5">
          <Avatar name={name} hue={hue} photo={photo} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium text-sidebar-strong">{name}</span>
            <span className="truncate text-xs font-normal text-sidebar-quiet">{line}</span>
          </span>
          <span className="shrink-0 pe-2">
            <ShellGlyph name="chevrons-up-down" size="sm" tone="current" />
          </span>
        </SidebarButton>
      )}
    />
  );
}
