import { Text } from '../../primitives/Text';
import { Menu } from '../Menu';
import type { PageHeadProps } from './PageHead.types';

/**
 * A page's name at the start, its one main act at the end, and the other acts behind three dots. The act
 * stands beside the name on every width; on a phone the sentence under it has the whole line.
 */
export function PageHead({ title, lead, act, more }: PageHeadProps) {
  const hasMore = more !== undefined && more.items.length > 0;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1 pb-6 max-md:items-center">
      <Text variant="title" as="h1" twoLines>
        {title}
      </Text>
      {act === undefined && !hasMore ? null : (
        <div className="flex items-center gap-2 md:row-span-2 md:self-start">
          {act}
          {hasMore ? <Menu label={more.label} items={more.items} /> : null}
        </div>
      )}
      {lead === undefined ? null : (
        <div className="col-start-1 max-w-prose max-md:col-span-full">
          <Text color="secondary">{lead}</Text>
        </div>
      )}
    </div>
  );
}
