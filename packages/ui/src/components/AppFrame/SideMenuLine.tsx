import { isPlainPress } from '../../primitives/plain-press';
import { cn } from '../../shadcn/cn';
import { Glide } from '../../shadcn/glide';
import { SidebarLink } from '../../shadcn/sidebar';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../LanguageProvider/use-format';
import { countDrawn } from './AppFrame.logic';
import type { SideMenuItem, SideMenuProps } from './AppFrame.types';

interface SideMenuLineProps {
  item: SideMenuItem;
  current: boolean;
  folded: boolean;
  /** The lit fill's name: the menu beside the page and the one over it each have their own. */
  lit: string;
  onNavigate: SideMenuProps['onNavigate'];
}

export function SideMenuLine({ item, current, folded, lit, onNavigate }: SideMenuLineProps) {
  const format = useFormat();
  const { label, glyph, href, waiting } = item;
  const waits = waiting !== undefined && waiting.count > 0 ? waiting : undefined;
  return (
    <li className="relative">
      {current ? <Glide id={lit} className="rounded-sm bg-sidebar-accent" /> : null}
      <SidebarLink tip={folded ? label : undefined}>
        <a
          href={href}
          aria-current={current ? 'page' : undefined}
          data-tour={`menu-${item.key}`}
          onClick={(event) => {
            if (!isPlainPress(event)) return;
            event.preventDefault();
            onNavigate(item);
          }}
        >
          <ShellGlyph name={glyph} size="sm" tone="current" />
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {waits === undefined ? null : (
            <span className="shrink-0">
              <span
                dir="ltr"
                aria-hidden="true"
                className={cn(
                  'text-xs font-normal tabular-nums',
                  current ? 'text-inherit' : 'text-sidebar-quiet',
                )}
              >
                {countDrawn(waits.count, format.number)}
              </span>
              <span className="rl-spoken-only">{waits.said}</span>
            </span>
          )}
        </a>
      </SidebarLink>
      {waits === undefined ? null : (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 start-6.5 size-2 rounded-full bg-sidebar-accent-foreground opacity-0 ring-2 ring-sidebar transition-opacity group-data-[collapsible=icon]/sidebar:opacity-100"
        />
      )}
    </li>
  );
}
