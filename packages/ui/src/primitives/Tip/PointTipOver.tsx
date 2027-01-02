import { Tooltip, TooltipContent } from '../../shadcn/tooltip';
import type { PointTipProps } from './Tip.types';

export function PointTipOver({ open, at, className, children }: PointTipProps) {
  return (
    <Tooltip open={open}>
      <TooltipContent anchor={at} aria-hidden="true" className={className}>
        {children}
      </TooltipContent>
    </Tooltip>
  );
}
