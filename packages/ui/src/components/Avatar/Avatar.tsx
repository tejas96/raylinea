import { cn } from '../../shadcn/cn';
import { personInitials } from './Avatar.logic';
import type { AvatarProps } from './Avatar.types';
import './Avatar.css';

const SIDE = { 24: 'size-6', 28: 'size-7', 40: 'size-10', 64: 'size-16 text-lg' } as const;

/** Undrawn for a screen reader: the name stands beside it. The slot keeps it as the side menu folds. */
export function Avatar({ name, hue, photo, size = 28 }: AvatarProps) {
  return (
    <span
      data-slot="avatar"
      aria-hidden="true"
      data-hue={hue}
      className={cn(
        'rl-hue grid shrink-0 place-items-center overflow-hidden rounded-full text-xs',
        SIDE[size],
      )}
    >
      {photo === undefined ? (
        personInitials(name)
      ) : (
        <img src={photo} alt="" className="size-full object-cover" />
      )}
    </span>
  );
}
