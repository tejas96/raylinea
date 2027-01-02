import { type Before, late } from '../../primitives/late';
import { cn } from '../../shadcn/cn';
import type { CutProps } from './WayLine.types';

const CutBefore: Before<CutProps> = ({ children, className }) => (
  <span className={cn('block truncate', className)}>{children}</span>
);

/** One line of words, cut where its column ends; the whole of it in a tip. */
export const Cut = late<CutProps>(
  () => import('./CutWhole').then((file) => file.CutWhole),
  CutBefore,
);
