import { type RefObject, useRef } from 'react';
import { useFocusWhenLeaving } from '../../primitives/FocusAfter';
import { isPlainPress } from '../../primitives/plain-press';
import { Text } from '../../primitives/Text';
import { Checkbox } from '../../shadcn/checkbox';
import { cn } from '../../shadcn/cn';
import { Unfold } from '../../shadcn/unfold';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Avatar } from '../Avatar';
import { Button } from '../Button';
import { Menu } from '../Menu';
import type { WorkLine } from './WorkRow.types';

interface WorkRowProps {
  line: WorkLine;
  /** Where the keyboard goes when the line is settled and leaves. */
  list: RefObject<HTMLElement | null>;
}

const CIRCLE =
  'size-5 rounded-full before:rounded-full after:absolute after:-inset-3 after:content-[""]';

/** What, why, when and the one act. Under the `sm` step the act goes below the words. */
export function WorkRow({ line, list }: WorkRowProps) {
  const row = useRef<HTMLDivElement>(null);
  useFocusWhenLeaving(row, list);
  const { title, open, about, comments, tick, when, who, act, more } = line;
  const isDone = tick?.isDone === true;
  return (
    <Unfold as="li" className="border-0 border-b border-solid border-border last:border-b-0">
      <div ref={row} className="flex min-w-0 items-start gap-3 py-3">
        {tick === undefined ? null : (
          <span className="flex h-control-sm shrink-0 items-center">
            <Checkbox
              className={CIRCLE}
              checked={isDone}
              disabled={tick.onChange === undefined}
              aria-label={tick.label}
              onCheckedChange={(next) => tick.onChange?.(next)}
            />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex min-h-control-sm min-w-40 flex-1 flex-col justify-center gap-0.5 text-sm">
            <Title title={title} open={open} isDone={isDone} />
            {about === undefined ? null : (
              <span className="text-pretty text-muted-foreground [overflow-wrap:anywhere]">
                {about}
              </span>
            )}
          </div>
          {comments === undefined ? null : (
            <span className="flex shrink-0 items-center gap-1 text-sm text-muted-foreground tabular-nums max-md:order-last">
              <ShellGlyph name="comment" size="sm" tone="current" />
              <span aria-hidden="true">{comments.count}</span>
              <Text as="span" spokenOnly>
                {comments.label}
              </Text>
            </span>
          )}
          {when === undefined && who === undefined ? null : (
            <span className="flex shrink-0 items-center gap-3 text-sm max-md:order-last">
              {when === undefined ? null : (
                <span
                  className={when.isLate === true ? 'text-destructive' : 'text-muted-foreground'}
                >
                  {when.said}
                </span>
              )}
              {who === undefined ? null : <Avatar size={24} {...who} />}
            </span>
          )}
          {act === undefined ? null : (
            <span className="shrink-0 max-md:order-last max-md:ms-auto">
              <Button size="sm" variant="secondary" loading={act.isOut} onClick={act.onPress}>
                {act.label}
              </Button>
            </span>
          )}
        </div>
        {more === undefined ? null : <Menu label={more.label} items={more.items} />}
      </div>
    </Unfold>
  );
}

function Title({
  title,
  open,
  isDone,
}: Pick<WorkLine, 'title' | 'open'> & { readonly isDone: boolean }) {
  const ink = cn(
    'font-medium [overflow-wrap:anywhere]',
    isDone ? 'text-muted-foreground line-through' : 'text-foreground',
  );
  if (open === undefined) return <span className={ink}>{title}</span>;
  return (
    <a
      href={open.href}
      className={cn('self-start rounded-2xs no-underline underline-offset-4 hover:underline', ink)}
      onClick={(event) => {
        if (!isPlainPress(event)) return;
        event.preventDefault();
        open.onOpen();
      }}
    >
      {title}
    </a>
  );
}
