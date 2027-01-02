import { Container, Highlight, Provider } from '@animate-ui/react/primitives/sidebar';
import { type ComponentPropsWithRef, cloneElement, type ReactNode } from 'react';
import { type Before, late } from '../primitives/late';
import { cn } from './cn';
import { LINE, type SidebarLineProps } from './sidebar-line';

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

/** React's own types have no name for a `data-` prop outside JSX. */
const MARKED: ComponentPropsWithRef<'a'> = {
  ...{ 'data-sidebar': 'menu-button' },
  className: LINE,
};

const LinkBefore: Before<SidebarLineProps> = ({ children, hold }) =>
  cloneElement(children, { ...MARKED, ref: hold });

/** A line that goes somewhere, given its link. */
export const SidebarLink = late<SidebarLineProps>(
  () => import('./sidebar-tip').then((file) => file.SidebarTip),
  LinkBefore,
);

/** A line that opens something: the account's menu. */
export function SidebarButton({ className, ...props }: ComponentPropsWithRef<'button'>) {
  return (
    <button type="button" data-sidebar="menu-button" className={cn(LINE, className)} {...props} />
  );
}
