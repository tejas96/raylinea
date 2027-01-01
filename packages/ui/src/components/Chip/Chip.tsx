import { Badge as BaseBadge } from '../../shadcn/badge';
import { cn } from '../../shadcn/cn';
import { Toggle } from '../../shadcn/toggle';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { isCategoryHue } from '../Avatar/Avatar.logic';
import type { BadgeProps, ChipProps } from './Chip.types';

/** A small choice among others, or a small act. The chosen one has an ink outline, on the fill it had. */
export function Chip({ children, active, onClick, pick = false, glyph }: ChipProps) {
  return (
    <Toggle
      data-slot="chip"
      shape={pick ? 'control' : 'pill'}
      className={cn(glyph !== undefined && 'ps-2')}
      aria-pressed={active}
      onClick={onClick}
    >
      {glyph === undefined ? null : <ShellGlyph name={glyph} size="sm" />}
      {children}
    </Toggle>
  );
}

/** A small tinted label. A hue takes the avatar's own mix (`hg-hue`), so a label and a face match. */
export function Badge({ children, tone = 'neutral' }: BadgeProps) {
  if (tone === 'neutral')
    return (
      <BaseBadge className="bg-control text-muted-foreground inset-ring inset-ring-border">
        {children}
      </BaseBadge>
    );
  if (isCategoryHue(tone))
    return (
      <BaseBadge className="hg-hue" data-hue={tone}>
        {children}
      </BaseBadge>
    );
  return (
    <BaseBadge className="hg-tone" data-tone={tone}>
      {children}
    </BaseBadge>
  );
}
