import type { TranslatedText } from '@raylinea/contracts';
import type { WayPart } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import type { ReactNode } from 'react';
import { isPlainPress } from '../../primitives/plain-press';
import { Text } from '../../primitives/Text';
import { cn } from '../../shadcn/cn';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../shadcn/tooltip';
import { useWayNames } from './use-way-names';
import { placeOf } from './WayLine.shapes';
import type { WayFact, WayLineProps } from './WayLine.types';

type PlaceProps = Pick<WayLineProps, 'at' | 'facts' | 'pages' | 'onNavigate' | 'isLost'> & {
  part: WayPart;
  onLeave?: () => void;
};

/** `done`, `now` or `later`, as the line shows it. */
function stateOf(part: WayPart, at: WayPart): 'done' | 'now' | 'later' {
  const steps = placeOf(part) - placeOf(at);
  if (steps === 0) return 'now';
  return steps < 0 ? 'done' : 'later';
}

const NAME_INK = {
  done: 'text-foreground',
  now: 'font-medium text-foreground',
  later: 'text-placeholder',
} as const;

/** A part is one press where it has a page, and plain words where it has none. */
function Place({
  href,
  onNavigate,
  className,
  children,
}: {
  href: string | undefined;
  onNavigate: WayLineProps['onNavigate'];
  className: string;
  children: ReactNode;
}) {
  if (href === undefined || onNavigate === undefined) {
    return <div className={className}>{children}</div>;
  }
  return (
    <a
      href={href}
      onClick={(event) => {
        if (!isPlainPress(event)) return;
        event.preventDefault();
        onNavigate(href);
      }}
      className={cn(className, 'rounded-sm text-inherit no-underline hover:bg-accent')}
    >
      {children}
    </a>
  );
}

/** One line of words, cut where its column ends; the whole of it in a tip. */
function Cut({ children, className }: { children: string; className: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span />} className={cn('block truncate', className)}>
        {children}
      </TooltipTrigger>
      <TooltipContent aria-hidden="true">{children}</TooltipContent>
    </Tooltip>
  );
}

const factInk = (fact: WayFact) =>
  fact.isLate === true ? 'text-destructive' : 'text-muted-foreground';

/** How a screen reader hears where the part stands. */
function Said({ part, at }: { part: WayPart; at: WayPart }) {
  const t = useT();
  const said = { done: t('way.done'), now: t('way.now'), later: t('way.later') };
  return <span className="rl-spoken-only">{said[stateOf(part, at)]}</span>;
}

/** A part under the line on a wide page: its name, then what is known of it. */
export function WayColumn({
  part,
  at,
  facts,
  pages,
  onNavigate,
  figure,
  name,
  isOfAll = false,
}: PlaceProps & {
  /** How many jobs stand here, on the line of the whole company. */
  figure?: string;
  name?: TranslatedText;
  label?: TranslatedText;
  isOfAll?: boolean;
}) {
  const names = useWayNames();
  const fact = facts?.[part];
  return (
    <li className="min-w-0" aria-current={!isOfAll && part === at ? 'step' : undefined}>
      <Place
        href={pages?.[part]}
        onNavigate={onNavigate}
        className="-mx-2 block min-h-touch px-2 text-sm"
      >
        <Cut className={NAME_INK[isOfAll ? 'done' : stateOf(part, at)]}>{name ?? names[part]}</Cut>
        {isOfAll ? null : <Said part={part} at={at} />}
        {figure === undefined ? null : (
          <Text as="span" variant="figure" className="block">
            {figure}
          </Text>
        )}
        {fact === undefined ? null : (
          <Cut className={cn('text-xs', factInk(fact))}>{fact.said}</Cut>
        )}
      </Place>
    </li>
  );
}

/** The same in the sheet of a phone: one row for each part. */
export function WayRow({ part, at, facts, pages, onNavigate, onLeave }: PlaceProps) {
  const names = useWayNames();
  const fact = facts?.[part];
  return (
    <li
      className="border-0 border-b border-solid border-border last:border-b-0"
      aria-current={part === at ? 'step' : undefined}
    >
      <Place
        href={pages?.[part]}
        onNavigate={(href) => {
          onLeave?.();
          onNavigate?.(href);
        }}
        className="flex min-h-touch items-center gap-3 py-2 text-reading"
      >
        <span className={cn('flex-1', NAME_INK[stateOf(part, at)])}>{names[part]}</span>
        <Said part={part} at={at} />
        {fact === undefined ? null : (
          <span className={cn('text-sm', factInk(fact))}>{fact.said}</span>
        )}
      </Place>
    </li>
  );
}
