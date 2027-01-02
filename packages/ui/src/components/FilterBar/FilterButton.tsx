import { useT } from '@raylinea/i18n/react';
import { useRef } from 'react';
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
import { answersOf, toggled } from './FilterBar.logic';
import type { Filter, FilterOption } from './FilterBar.types';
import { MenuFinder } from './MenuFinder';
import { QuestionToggle } from './QuestionToggle';
import { TakeOff } from './TakeOff';

/** The value of the line that takes a filter off: no option of the caller's can have it. */
const ANY = Symbol('any');

/** One question. Its button shows the answer beside the question, and takes the chosen look with it. */
export function FilterButton({ filter }: { filter: Filter }) {
  const { count, names } = answersOf(filter);
  const t = useT();
  const on = count > 0;
  const answers = names.length === count ? names.join(', ') : t('filter.many', { count });
  const opener = useRef<HTMLSpanElement>(null);
  const takeOff = () => {
    if (filter.many === true) filter.onChange([]);
    else filter.onChange(null);
    // The cross goes with the answer, and the keyboard stays at its question.
    opener.current?.querySelector('button')?.focus({ preventScroll: true });
  };
  return (
    <span ref={opener} className="relative inline-flex max-w-full">
      <QuestionMenu {...{ filter, on, count, answers }} />
      {on ? (
        <TakeOff label={t('filter.takeOff', { filter: filter.label })} onPress={takeOff} />
      ) : null}
    </span>
  );
}

interface QuestionMenuProps {
  readonly filter: Filter;
  readonly on: boolean;
  readonly count: number;
  readonly answers: string;
}

function QuestionMenu({ filter, on, count, answers }: QuestionMenuProps) {
  const t = useT();
  return (
    <Menu modal={false}>
      <MenuTrigger
        aria-label={on ? t('filter.chosen', { filter: filter.label, answers }) : filter.label}
        render={(opener: OpenerProps) => (
          <QuestionToggle
            {...opener}
            question={filter.label}
            answer={on ? (count === 1 ? answers : t('filter.many', { count })) : null}
          />
        )}
      />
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
