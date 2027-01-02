import { Tooltip } from '@base-ui/react/tooltip';
import { theme } from '@raylinea/theme';
import { type ReactNode, useId } from 'react';
import { useJoinedRef } from '../../shadcn/opener';
import { type Before, late } from '../late';
import type { TipProps } from './Tip.types';

/** Mounted once, over the whole app: from one tip to its neighbour there is no wait. */
export function TipProvider({ children }: { children: ReactNode }) {
  return <Tooltip.Provider delay={theme.motion.tipDelayMs}>{children}</Tooltip.Provider>;
}

/** The control alone, with what a screen reader hears of it. */
const TipBefore: Before<TipProps> = ({ reason, opener, children, hold }) => {
  const id = useId();
  const ref = useJoinedRef<HTMLButtonElement>(hold, opener?.ref);
  return (
    <>
      {children({
        ...opener,
        ref,
        ...(reason !== undefined && { 'aria-describedby': id }),
      })}
      {reason === undefined ? null : (
        <span id={id} className="rl-spoken-only">
          {reason}
        </span>
      )}
    </>
  );
};

/**
 * The one tip: a line of words over a control while a mouse rests on it, the keyboard stands on it or
 * a finger is held on it. A tap opens a reason too, since the control does nothing else. With no words
 * the control stands alone, the same element, so it keeps the focus when words come or go.
 */
export const Tip = late<TipProps>(
  () => import('./TipOver').then((file) => file.TipOver),
  TipBefore,
);
