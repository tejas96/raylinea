import { Press } from '../../shadcn/press';
import { IconTile } from '../Card';
import type { ListRowProps } from './ListRow.types';

/** One thing with its mark. Its words stand on the edge of what holds it; only its grey goes past. */
export function ListRow({ icon, title, subtitle, trailing, onClick }: ListRowProps) {
  return (
    <Press
      data-slot="list-row"
      className="-mx-3 flex min-h-touch w-[calc(100%+var(--sp-6))] cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-start transition-[background-color] hover:bg-accent"
      onClick={onClick}
    >
      <IconTile size={32}>{icon}</IconTile>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">{title}</span>
        {subtitle === undefined ? null : (
          <span className="block truncate text-sm text-muted-foreground">{subtitle}</span>
        )}
      </span>
      {trailing}
    </Press>
  );
}
