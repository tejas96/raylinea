import { isPlainPress } from '../../primitives/plain-press';
import { cn } from '../../shadcn/cn';
import { Glide } from '../../shadcn/glide';
import { SidebarLink } from '../../shadcn/sidebar';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../MarketProvider';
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
      {current ? (
        <Glide id={lit} className="rounded-md bg-sidebar-accent">
          <span className="absolute inset-y-2.5 -left-1.5 w-0.75 rounded-full bg-sidebar-mark" />
        </Glide>
      ) : null}
      <SidebarLink tip={folded ? label : undefined}>
        <a
          href={href}
          aria-current={current ? 'page' : undefined}
          onClick={(event) => {
            if (!isPlainPress(event)) return;
            event.preventDefault();
            onNavigate(item);
          }}
        >
          <ShellGlyph name={glyph} size="nav" tone="current" />
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {waits === undefined ? null : (
            <span className="shrink-0">
              <span
                aria-hidden="true"
                className={cn(
                  'inline-grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs text-sidebar-accent-foreground tabular-nums',
                  current ? 'bg-sidebar' : 'bg-sidebar-border',
                )}
              >
                {countDrawn(waits.count, format.number)}
              </span>
              <span className="hg-spoken-only">{waits.said}</span>
            </span>
          )}
        </a>
      </SidebarLink>
      {waits === undefined ? null : (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-6.5 size-2 rounded-full bg-sidebar-mark opacity-0 ring-2 ring-sidebar transition-opacity group-data-[collapsible=icon]/sidebar:opacity-100"
        />
      )}
    </li>
  );
}
