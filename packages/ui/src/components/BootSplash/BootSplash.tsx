import { colors } from '../../primitives/Color/colors';
import { IndeterminateRail } from '../PendingAction/IndeterminateRail';
import { Wordmark } from '../Wordmark/Wordmark';
import type { BootSplashProps } from './BootSplash.types';

/** The session's wait (`BootSplash.types.ts`), filling the window; it fades in after the skeleton delay. */
export function BootSplash({ label }: BootSplashProps) {
  return (
    <div className="hg-boot" role="status" aria-label={label}>
      <div className="hg-boot-mark">
        <Wordmark size={30} />
        {/* Shorter than the logo, two pixels thin: a line, never a bar. */}
        <IndeterminateRail width="var(--sp-24)" thickness={2} tone={colors['logo-sun']} />
      </div>
    </div>
  );
}
