import { useT } from '@raylinea/i18n/react';
import type { Ref } from 'react';
import { Text } from '../../primitives/Text';
import { cn } from '../../shadcn/cn';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { Fact, FactListProps } from './FactList.types';
import { useFieldInPlace } from './use-field-in-place';

/**
 * **What is known of a record**, each fact changed where it stands: a press turns the words into their
 * field, Enter or a press elsewhere turns it back. What nobody told yet is one line of names at the end,
 * so the page shows what is known. Saving is the caller's, as somebody types.
 */
export function FactList({ title, more, facts, at, onAt, isWide = false, foot }: FactListProps) {
  const isRow = ({ key, value, field }: Fact) =>
    value !== null || (key === at && field !== undefined);
  const missing = facts.filter((fact) => !isRow(fact) && (fact.field ?? fact.onPress));
  return (
    <section className="flex flex-col gap-2">
      <div className="flex min-h-control-sm items-center justify-between gap-4">
        <Text variant="heading" as="h2">
          {title}
        </Text>
        {more}
      </div>
      <dl
        className={cn(
          'm-0 grid gap-x-12',
          isWide && 'grid-cols-[repeat(auto-fit,minmax(min(100%,calc(var(--sp-16)*5)),1fr))]',
        )}
      >
        {facts.filter(isRow).map((fact) => (
          <FactRow key={fact.key} fact={fact} isOpen={at === fact.key} onAt={onAt} />
        ))}
        {missing.length === 0 ? null : <Missing facts={missing} onAt={onAt} />}
      </dl>
      {foot}
    </section>
  );
}

const ROW =
  'flex min-h-touch items-start gap-3 border-0 border-b border-solid border-border text-sm last:border-b-0';
const LABEL = 'w-30 shrink-0 py-in-touch text-muted-foreground';

interface FactRowProps {
  readonly fact: Fact;
  readonly isOpen: boolean;
  readonly onAt: FactListProps['onAt'];
}

function FactRow({ fact, isOpen, onAt }: FactRowProps) {
  const { key, label, value, field, onPress } = fact;
  const isShown = isOpen && field !== undefined;
  const { row, opener } = useFieldInPlace({ isOpen: isShown, onClose: () => onAt(null) });
  const change = field === undefined ? onPress : () => onAt(key);
  return (
    <div ref={row} data-fact={key} className={ROW}>
      {isShown ? (
        <>
          <dt className="rl-spoken-only">{label}</dt>
          <dd className="m-0 w-full py-3">{field(() => onAt(null))}</dd>
        </>
      ) : (
        <>
          <dt className={LABEL}>{label}</dt>
          <dd className="m-0 min-w-0 flex-1">
            {change === undefined ? (
              <span className="block py-in-touch wrap-break-word text-foreground">{value}</span>
            ) : (
              <FactPress ref={opener} fact={fact} onPress={change} />
            )}
          </dd>
        </>
      )}
    </div>
  );
}

interface FactPressProps {
  readonly ref: Ref<HTMLButtonElement>;
  readonly fact: Fact;
  readonly onPress: () => void;
}

/** The words themselves are the press; a pencil says so under the pointer and the keyboard. */
function FactPress({ ref, fact: { label, value }, onPress }: FactPressProps) {
  const t = useT();
  return (
    <button
      ref={ref}
      type="button"
      onClick={onPress}
      aria-description={t('factList.change', { fact: label })}
      className="group/fact -mx-2 flex min-h-touch w-[calc(100%+var(--sp-4))] cursor-pointer items-start gap-2 rounded-sm border-0 bg-transparent px-2 text-start text-foreground [font:inherit] hover:bg-accent"
    >
      <span className="block min-w-0 flex-1 py-in-touch wrap-break-word">{value}</span>
      <span className="py-in-touch opacity-0 transition-opacity group-hover/fact:opacity-100 group-focus-visible/fact:opacity-100">
        <ShellGlyph name="pencil" size="dense" tone="secondary" still />
      </span>
    </button>
  );
}

interface MissingProps {
  readonly facts: readonly Fact[];
  readonly onAt: FactListProps['onAt'];
}

function Missing({ facts, onAt }: MissingProps) {
  const t = useT();
  return (
    <div className="col-span-full flex flex-wrap gap-x-4 py-2 text-sm">
      <dt className="py-1 text-muted-foreground max-md:py-in-touch">{t('factList.addShort')}</dt>
      <dd className="contents">
        {facts.map(({ key, label, ask, field, onPress }) => (
          <button
            key={key}
            type="button"
            onClick={field === undefined ? onPress : () => onAt(key)}
            aria-label={t('factList.add', { fact: label })}
            className="cursor-pointer border-0 bg-transparent px-0 py-1 text-start text-info [font:inherit] hover:underline max-md:py-in-touch"
          >
            {ask ?? label}
          </button>
        ))}
      </dd>
    </div>
  );
}
