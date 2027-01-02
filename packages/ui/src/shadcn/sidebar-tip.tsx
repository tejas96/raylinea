import { LINE, type SidebarLineProps } from './sidebar-line';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

/** The link with its tip, as soon as the tip's code is there. */
export function SidebarTip({ tip, children }: SidebarLineProps) {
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
