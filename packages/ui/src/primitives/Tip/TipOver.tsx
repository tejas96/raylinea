import { useId, useState } from 'react';
import { joinOpeners } from '../../shadcn/opener';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../shadcn/tooltip';
import type { TipProps } from './Tip.types';
import { useHeldFinger } from './use-held-finger';

/** The tip with all it does, as soon as its code is there. */
export function TipOver({ name, reason, opener, children }: TipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const held = useHeldFinger(setOpen);
  const words = reason ?? name;
  // An open menu or bubble of the control's own says more than its name.
  const silent = words === undefined || opener?.['aria-expanded'] === true;
  return (
    <>
      <Tooltip
        open={open}
        onOpenChange={(next, details) => {
          // Escape is the page's too: the tip goes, and the key still reaches what it is for.
          if (details.reason === 'escape-key') {
            details.cancel();
            details.allowPropagation();
          }
          setOpen(next);
        }}
        disabled={silent}
        disableHoverablePopup={reason === undefined}
      >
        <TooltipTrigger
          {...joinOpeners(silent ? {} : held, opener)}
          {...(reason !== undefined && {
            'aria-describedby': id,
            onClick: () => setOpen(true),
          })}
          closeOnClick={reason === undefined}
          render={children}
        />
        <TooltipContent aria-hidden="true">{words}</TooltipContent>
      </Tooltip>
      {/* What a screen reader hears: the tip itself is hidden from it. */}
      {reason === undefined ? null : (
        <span id={id} className="rl-spoken-only">
          {reason}
        </span>
      )}
    </>
  );
}
