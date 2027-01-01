import { Tabs as TabsPrimitive } from '@animate-ui/react/primitives/base-ui/tabs';
import { cn, type Styled } from './cn';

/** Base UI's tabs, moved by Animate UI: the line slides to the chosen tab, and its panel comes from that side. */
export const Tabs = TabsPrimitive.Root;
export const TabsPanel = TabsPrimitive.Panel;

export function TabsList({ className, ...props }: Styled<TabsPrimitive.List.Props>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn('relative flex w-max gap-1', className)}
      {...props}
    />
  );
}

/** Under the words, never behind them. */
const LINE =
  'after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-chosen after:opacity-0 data-active:after:opacity-100';

/**
 * One tab: words alone, and a line in the main ink under the chosen one. The line that slides is a copy of
 * the tab that keeps its `data-active` and no `aria-selected`, so the chosen look is written by the first.
 */
export function TabsTab({ className, ...props }: Styled<TabsPrimitive.Tab.Props>) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-tab"
      className={cn(
        'relative inline-flex h-control min-h-touch shrink-0 cursor-pointer items-center gap-2 rounded-sm px-3 text-sm font-medium whitespace-nowrap text-muted-foreground no-underline -outline-offset-2 transition-colors select-none hover:text-foreground data-active:text-foreground off:cursor-not-allowed off:text-disabled',
        LINE,
        className,
      )}
      {...props}
    />
  );
}
