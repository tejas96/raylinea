import { motion } from 'motion/react';
import { useId } from 'react';
import { isPlainPress } from '../../primitives/plain-press';
import { cn } from '../../shadcn/cn';
import { Glide } from '../../shadcn/glide';
import type { PagePart, PartsPageProps } from './PartsPage.types';
import { groupsOf } from './parts-groups';

/**
 * A page of settings: the names of its parts at the start, the part in view beside them, each with its
 * own address. A narrow page has no room for the names: the bar over it leads back to their list.
 */
export function PartsPage({ label, parts, current, onNavigate, children, beside }: PartsPageProps) {
  const lit = useId();
  return (
    <div className="flex w-full max-w-page-wide min-w-0 flex-1 gap-x-12">
      <motion.nav layoutRoot aria-label={label} className="w-48 shrink-0 max-lg:hidden">
        <div className="-ms-3 flex flex-col gap-5">
          {groupsOf(parts).map(({ name, items }) => (
            <div key={name ?? ''}>
              {name === undefined ? null : (
                <span className="block px-3 pb-1 text-xs text-muted-foreground">{name}</span>
              )}
              <ul aria-label={name} className="m-0 flex list-none flex-col gap-0.5 p-0">
                {items.map((part) => (
                  <Part
                    key={part.key}
                    part={part}
                    current={part.key === current}
                    lit={lit}
                    onNavigate={onNavigate}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </motion.nav>
      {/* Two narrow columns read worse than one: what stands beside the form goes under it first. */}
      <div className="flex min-w-0 flex-1 gap-x-12 gap-y-6 max-xl:flex-col">
        <div className="w-full min-w-0 xl:flex-1">{children}</div>
        {beside === undefined ? null : <div className="min-w-0 xl:flex-1">{beside}</div>}
      </div>
    </div>
  );
}

interface PartProps {
  part: PagePart;
  current: boolean;
  lit: string;
  onNavigate: PartsPageProps['onNavigate'];
}

function Part({ part, current, lit, onNavigate }: PartProps) {
  return (
    <li className="relative">
      {current ? <Glide id={lit} className="rounded-sm bg-accent" /> : null}
      <a
        href={part.href}
        aria-current={current ? 'page' : undefined}
        onClick={(event) => {
          if (!isPlainPress(event)) return;
          event.preventDefault();
          onNavigate(part);
        }}
        className={cn(
          'relative flex min-h-nav-row items-center rounded-sm px-3 text-sm whitespace-nowrap no-underline',
          current ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
        )}
      >
        {part.label}
      </a>
    </li>
  );
}
