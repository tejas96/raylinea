import type { TranslatedText } from '@raylinea/contracts';
import { theme } from '@raylinea/theme';
import { type ReactElement, type ReactNode, useId, useState } from 'react';
import { joinOpeners, type OpenerProps } from '../../shadcn/opener';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../../shadcn/tooltip';
import { useHeldFinger } from './use-held-finger';

/** Mounted once, over the whole app: from one tip to its neighbour there is no wait. */
export function TipProvider({ children }: { children: ReactNode }) {
  return <TooltipProvider delay={theme.motion.tipDelayMs}>{children}</TooltipProvider>;
}

interface TipProps {
  /** The name of a control that draws no word: its spoken name already, so a screen reader has it. */
  name?: TranslatedText;
  /** Why the control is off. It takes the name's place, and the control is described by it. */
  reason?: TranslatedText;
  /** What the control has of its own, or what another layer adds to it; `children` gets it back. */
  opener?: OpenerProps;
  children: (opener: OpenerProps) => ReactElement;
}

/**
 * The one tip: a line of words over a control while a mouse rests on it, the keyboard stands on it or
 * a finger is held on it. A tap opens a reason too, since the control does nothing else. With no words
 * the control stands alone, the same element, so it keeps the focus when words come or go.
 */
export function Tip({ name, reason, opener, children }: TipProps) {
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
