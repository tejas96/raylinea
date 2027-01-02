import { useT } from '@raylinea/i18n/react';
import type { OpenerProps } from '../../shadcn/opener';
import type { Filter } from './FilterBar.types';
import { QuestionToggle } from './QuestionToggle';

export interface QuestionMenuProps {
  readonly filter: Filter;
  readonly on: boolean;
  readonly count: number;
  readonly answers: string;
}

/** The question's button, its name and its answer: the same before and after its list is there. */
export function Question({
  opener,
  filter,
  on,
  count,
  answers,
}: QuestionMenuProps & { opener: OpenerProps }) {
  const t = useT();
  return (
    <QuestionToggle
      {...opener}
      aria-label={on ? t('filter.chosen', { filter: filter.label, answers }) : filter.label}
      question={filter.label}
      answer={on ? (count === 1 ? answers : t('filter.many', { count })) : null}
    />
  );
}
