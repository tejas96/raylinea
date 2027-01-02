import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';

/** The look of a line of the menu: its icon keeps its place as the menu folds. */
export const LINE =
  'relative flex h-nav-row w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-sm border-0 bg-transparent px-3 text-start text-sm font-normal whitespace-nowrap text-inherit no-underline select-none hover:bg-sidebar-hover hover:text-sidebar-strong aria-[current=page]:font-medium aria-[current=page]:text-sidebar-accent-foreground';

export interface SidebarLineProps {
  /** Its words in a tip, once the menu is folded and draws none. */
  tip: ReactNode | undefined;
  children: ReactElement<ComponentPropsWithRef<'a'>>;
}
