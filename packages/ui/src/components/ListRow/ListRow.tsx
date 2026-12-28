import { Press } from '../../shadcn/press';
import { IconTile } from '../Card';
import type { ListRowProps } from './ListRow.types';

export function ListRow({ icon, title, subtitle, trailing, onClick }: ListRowProps) {
  return (
    <Press
      data-slot="list-row"
      className="flex min-h-touch w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left transition-[background-color] hover:bg-accent"
      onClick={onClick}
    >
      <IconTile size={32}>{icon}</IconTile>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body-sm font-semibold text-foreground">{title}</span>
        {subtitle === undefined ? null : (
          <span className="block truncate text-body-sm text-muted-foreground">{subtitle}</span>
        )}
      </span>
      {trailing}
    </Press>
  );
}
