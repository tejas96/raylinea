import { cn } from '../../shadcn/cn';
import { Avatar } from '../Avatar';
import { TextLink } from '../TextLink';
import type { PeopleListProps } from './WorkRow.types';

/** A few people beside a page, each with one fact. */
export function PeopleList({ label, people }: PeopleListProps) {
  return (
    <ul aria-label={label} className="m-0 flex list-none flex-col gap-3 p-0">
      {people.map(({ key, name, hue, photo, said, isLate, open }) => (
        <li key={key} className="flex min-w-0 items-center gap-3 text-sm">
          <Avatar size={28} name={name} hue={hue} photo={photo} />
          <span className="min-w-0 flex-1 truncate">
            {open === undefined ? (
              name
            ) : (
              <TextLink href={open.href} onNavigate={open.onOpen} tone="ink">
                {name}
              </TextLink>
            )}
          </span>
          <span
            className={cn(
              'shrink-0',
              isLate === true ? 'text-destructive' : 'text-muted-foreground',
            )}
          >
            {said}
          </span>
        </li>
      ))}
    </ul>
  );
}
