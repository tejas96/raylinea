import { cn } from '../../shadcn/cn';
import { tenantInitials } from '../TenantHeader/tenant-initials';
import type { AvatarProps } from './Avatar.types';
import './Avatar.css';

const SIDE = { 24: 'size-6', 32: 'size-8', 40: 'size-10' } as const;

/** Undrawn for a screen reader: the name stands beside it. The slot keeps it as the side menu folds. */
export function Avatar({ name, hue, size = 32 }: AvatarProps) {
  return (
    <span
      data-slot="avatar"
      aria-hidden="true"
      data-hue={hue}
      className={cn('hg-hue grid shrink-0 place-items-center rounded-full text-xs', SIDE[size])}
    >
      {tenantInitials(name)}
    </span>
  );
}
