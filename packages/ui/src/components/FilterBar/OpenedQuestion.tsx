import type { Started } from '../../primitives/late';
import {
  Menu,
  MenuCheckItem,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '../../shadcn/menu';
import type { OpenerProps } from '../../shadcn/opener';
import { useFormat } from '../LanguageProvider/use-format';
import { toggled } from './FilterBar.logic';
import type { Filter, FilterOption } from './FilterBar.types';
import { MenuFinder } from './MenuFinder';
import { Question, type QuestionMenuProps } from './Question';

/** The value of the line that takes a filter off: no option of the caller's can have it. */
const ANY = Symbol('any');

/** The question with its list, as soon as the list's code is there. */
export function OpenedQuestion({ startsOpen = false, ...question }: Started<QuestionMenuProps>) {
  const { filter } = question;
  return (
    <Menu modal={false} defaultOpen={startsOpen}>
      <MenuTrigger render={(opener: OpenerProps) => <Question {...question} opener={opener} />} />
      <MenuContent aria-labelledby={undefined} aria-label={filter.label} className="min-w-52">
        {filter.finds === undefined ? null : <MenuFinder {...filter.finds} />}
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
