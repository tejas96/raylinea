import { cn } from '../../shadcn/cn';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../shadcn/tooltip';
import type { CutProps } from './WayLine.types';

export function CutWhole({ children, className }: CutProps) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span />} className={cn('block truncate', className)}>
        {children}
      </TooltipTrigger>
      <TooltipContent aria-hidden="true">{children}</TooltipContent>
    </Tooltip>
  );
}
