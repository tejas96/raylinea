import { motion } from 'motion/react';
import { type CSSProperties, useEffect, useId, useRef } from 'react';
import { isPlainPress } from '../../primitives/plain-press';
import { cn } from '../../shadcn/cn';
import { Glide } from '../../shadcn/glide';
import type { PagePart, PartsPageProps } from './PartsPage.types';

const FORM: CSSProperties = { maxWidth: 'var(--form-max)' };

/**
 * A page of settings: the names of its parts at the start, the part in view beside them, each with its
 * own address. On a narrow page the names are one line that slides.
 */
export function PartsPage({
  label,
  parts,
  current,
  onNavigate,
  children,
  beside,
  wide = false,
}: PartsPageProps) {
  const lit = useId();
  return (
    <div className="flex min-w-0 flex-1 gap-x-12 gap-y-6 max-lg:flex-col">
      <motion.nav
        layoutRoot
        aria-label={label}
        className="lg:w-48 lg:shrink-0 max-lg:-mx-page-narrow max-lg:overflow-x-auto max-lg:px-page-narrow [scrollbar-width:none]"
      >
        <div className="flex gap-0.5 lg:-ms-3 lg:flex-col lg:gap-5">
          {groupsOf(parts).map(({ name, items }) => (
            <div key={name ?? ''}>
              {name === undefined ? null : (
                <span className="block px-3 pb-1 text-xs text-muted-foreground max-lg:hidden">
                  {name}
                </span>
              )}
              <ul aria-label={name} className="m-0 flex list-none gap-0.5 p-0 lg:flex-col">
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
      <div className="min-w-0 flex-1" style={wide ? undefined : FORM}>
        {children}
      </div>
      {beside === undefined ? null : <div className="min-w-0 flex-1">{beside}</div>}
    </div>
  );
}

interface PartsGroup {
  readonly name: PagePart['group'];
  readonly items: PagePart[];
}

/** In the order they come: a group starts where the name changes. */
function groupsOf(parts: readonly PagePart[]): readonly PartsGroup[] {
  const groups: PartsGroup[] = [];
  for (const part of parts) {
    const last = groups.at(-1);
    if (last !== undefined && last.name === part.group) last.items.push(part);
    else groups.push({ name: part.group, items: [part] });
  }
  return groups;
}

interface PartProps {
  part: PagePart;
  current: boolean;
  lit: string;
  onNavigate: PartsPageProps['onNavigate'];
}

function Part({ part, current, lit, onNavigate }: PartProps) {
  const line = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // On a phone the line of names is longer than the page: the one in view must show.
    if (current) line.current?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [current]);
  return (
    <li ref={line} className="relative shrink-0">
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
