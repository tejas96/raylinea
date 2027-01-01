import { cn } from '../../shadcn/cn';
import {
  Menu,
  MenuCheckItem,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '../../shadcn/menu';
import type { OpenerProps } from '../../shadcn/opener';
import { Toggle } from '../../shadcn/toggle';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../MarketProvider';
import { answersOf, toggled } from './FilterBar.logic';
import type { Filter, FilterBarWords, FilterOption } from './FilterBar.types';

/** The value of the line that takes a filter off: no option of the caller's can have it. */
const ANY = Symbol('any');

/** One question. Its button shows the answer beside the question, and takes the chosen look with it. */
export function FilterButton({ filter, words }: { filter: Filter; words: FilterBarWords }) {
  const { count, names } = answersOf(filter);
  const on = count > 0;
  const allNamed = names.length === count;
  return (
    <Menu modal={false}>
      <MenuTrigger
        aria-label={
          on
            ? words.chosen(filter.label, allNamed ? names.join(', ') : words.many(count))
            : filter.label
        }
        render={(opener: OpenerProps) => (
          <Toggle
            {...opener}
            shape="control"
            data-on={on}
            className={cn(
              'max-w-64 font-normal',
              on && 'bg-chosen-soft inset-ring-chosen hover:not-aria-pressed:bg-chosen-soft',
            )}
          >
            <span className={cn('shrink-0', on && 'text-muted-foreground')}>{filter.label}</span>
            {on ? (
              <span className="min-w-0 truncate font-medium">
                {allNamed && count === 1 ? names[0] : words.many(count)}
              </span>
            ) : null}
            <ShellGlyph name="chevron" size="dense" tone="current" still />
          </Toggle>
        )}
      />
      <MenuContent aria-labelledby={undefined} aria-label={filter.label} className="min-w-52">
        <Options filter={filter} />
      </MenuContent>
    </Menu>
  );
}

function Options({ filter }: { filter: Filter }) {
  if (filter.many === true) {
    const { chosen, onChange } = filter;
    return filter.options.map((option) => (
      <MenuCheckItem
        key={option.value}
        checked={chosen.includes(option.value)}
        onCheckedChange={() => onChange(toggled(chosen, option.value))}
      >
        <OptionFace {...option} />
      </MenuCheckItem>
    ));
  }
  return (
    <MenuRadioGroup value={filter.chosen ?? ANY}>
      <MenuRadioItem value={ANY} closeOnClick onClick={() => filter.onChange(null)}>
        {filter.any}
      </MenuRadioItem>
      {filter.options.map((option) => (
        <MenuRadioItem
          key={option.value}
          value={option.value}
          closeOnClick
          onClick={() => filter.onChange(option.value)}
        >
          <OptionFace {...option} />
        </MenuRadioItem>
      ))}
    </MenuRadioGroup>
  );
}

function OptionFace({ label, count }: FilterOption) {
  const format = useFormat();
  return (
    <>
      <span className="min-w-0 flex-1 wrap-break-word">{label}</span>
      {count === undefined ? null : (
        <span className="shrink-0 text-xs text-placeholder tabular-nums">
          {format.number(count)}
        </span>
      )}
    </>
  );
}
