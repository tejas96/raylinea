import { useT } from '@raylinea/i18n/react';
import { AnimatePresence } from 'motion/react';
import { type RefObject, useId, useRef } from 'react';
import { Text } from '../../primitives/Text';
import { Unfold } from '../../shadcn/unfold';
import { MoreButton } from '../Button/MoreButton';
import { useFormat } from '../LanguageProvider/use-format';
import { WorkRow } from './WorkRow';
import type { WorkGroup, WorkListProps } from './WorkRow.types';

/** The lines in their groups. A group that has no line more goes with its name. */
export function WorkList({ label, groups }: WorkListProps) {
  const list = useRef<HTMLElement>(null);
  const shown = groups.filter(({ lines }) => lines.length > 0);
  return (
    // The room under a group is inside it, so it closes with the group and nothing jumps at the end.
    <section
      ref={list}
      aria-label={label}
      tabIndex={-1}
      className="-mb-8 flex flex-col outline-none"
    >
      <AnimatePresence initial={false}>
        {shown.map((group) => (
          <Unfold key={group.key}>
            <div className="pb-8">
              <Group group={group} list={list} />
            </div>
          </Unfold>
        ))}
      </AnimatePresence>
    </section>
  );
}

function Group({ group, list }: { group: WorkGroup; list: RefObject<HTMLElement | null> }) {
  const t = useT();
  const format = useFormat();
  const id = useId();
  const { name, count, lines, more } = group;
  return (
    <>
      {name === undefined ? null : (
        <div className="flex items-baseline gap-2 pb-1">
          <span id={id}>
            <Text as="h2" variant="heading">
              {name}
            </Text>
          </span>
          {count === undefined ? null : (
            <span className="text-sm text-muted-foreground tabular-nums">
              {format.number(count)}
            </span>
          )}
        </div>
      )}
      <ul
        aria-labelledby={name === undefined ? undefined : id}
        className="m-0 flex list-none flex-col p-0"
      >
        <AnimatePresence initial={false}>
          {lines.map((line) => (
            <WorkRow key={line.key} line={line} list={list} />
          ))}
        </AnimatePresence>
      </ul>
      {more === undefined ? null : (
        <MoreButton
          more={more}
          label={more.label}
          failedLabel={t('list.failed')}
          focusAfter={list}
        />
      )}
    </>
  );
}
