import { Text } from '../../primitives/Text';
import { Menu } from '../Menu';
import type { PageHeadProps } from './PageHead.types';

/** A page's name at the start, its one main act at the end, and the other acts behind three dots. */
export function PageHead({ title, lead, act, more }: PageHeadProps) {
  const hasMore = more !== undefined && more.items.length > 0;
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 pb-6">
      <div className="flex max-w-prose min-w-0 flex-col gap-1">
        <Text variant="title" as="h1" twoLines>
          {title}
        </Text>
        {lead === undefined ? null : <Text color="secondary">{lead}</Text>}
      </div>
      {act === undefined && !hasMore ? null : (
        <div className="flex shrink-0 items-center gap-2">
          {act}
          {hasMore ? <Menu label={more.label} items={more.items} /> : null}
        </div>
      )}
    </div>
  );
}
