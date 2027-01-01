import { Container, Highlight, Provider } from '@animate-ui/react/primitives/sidebar';
import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { cn } from './cn';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

interface SidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
  /** Dark by itself, whatever the page is. */
  scheme?: 'dark';
  children: ReactNode;
}

/**
 * shadcn's sidebar, moved by Animate UI: it folds to its icons in one curve with the page beside it,
 * its words fade, and one fill glides after the pointer. Ctrl or Cmd with B folds it. The library
 * finds its lines by `data-sidebar`; of a line it keeps the first child as the rest fades, if that is
 * an icon or has the slot `avatar`.
 */
export function Sidebar({ open, onOpenChange, className, scheme, children }: SidebarProps) {
  return (
    <Provider className="contents" open={open} onOpenChange={onOpenChange}>
      <Container
        data-slot="sidebar"
        data-collapsible={open ? '' : 'icon'}
        data-scheme={scheme}
        className={cn(
          'group/sidebar w-sidebar shrink-0 overflow-hidden bg-sidebar text-sidebar-foreground data-[collapsible=icon]:w-sidebar-icon',
          className,
        )}
      >
        <Highlight className="flex h-full flex-col">{children}</Highlight>
      </Container>
    </Provider>
  );
}

/** A group's name; folded, a short line stands in its place. */
export function SidebarGroupLabel({ children, id }: { children: ReactNode; id: string }) {
  return (
    <div className="relative h-7">
      <div
        id={id}
        data-sidebar="group-label"
        className="truncate px-3 text-xs leading-7 text-sidebar-quiet group-data-[collapsible=icon]/sidebar:opacity-0"
      >
        {children}
      </div>
      <span
        aria-hidden="true"
        className="absolute inset-x-3 top-1/2 h-px bg-sidebar-border opacity-0 transition-opacity group-data-[collapsible=icon]/sidebar:opacity-100"
      />
    </div>
  );
}

/** The look of a line of the menu: its icon keeps its place as the menu folds. */
const LINE =
  'relative flex h-nav-row w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-sm border-0 bg-transparent px-3 text-start text-sm font-normal whitespace-nowrap text-inherit no-underline select-none hover:bg-sidebar-hover hover:text-sidebar-strong aria-[current=page]:font-medium aria-[current=page]:text-sidebar-accent-foreground';

interface SidebarLineProps {
  /** Its words in a tip, once the menu is folded and draws none. */
  tip: ReactNode | undefined;
  children: ReactElement<ComponentPropsWithRef<'a'>>;
}

/** A line that goes somewhere, given its link. */
export function SidebarLink({ tip, children }: SidebarLineProps) {
  return (
    <Tooltip disabled={tip === undefined}>
      <TooltipTrigger
        data-sidebar="menu-button"
        className={LINE}
        // A link, though the part's own type is a button.
        render={children}
      />
      <TooltipContent side="inline-end" sideOffset={16} aria-hidden="true">
        {tip}
      </TooltipContent>
    </Tooltip>
  );
}

/** A line that opens something: the account's menu. */
export function SidebarButton({ className, ...props }: ComponentPropsWithRef<'button'>) {
  return (
    <button type="button" data-sidebar="menu-button" className={cn(LINE, className)} {...props} />
  );
}
