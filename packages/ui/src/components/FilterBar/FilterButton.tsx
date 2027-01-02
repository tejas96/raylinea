import { useT } from '@raylinea/i18n/react';
import { useRef } from 'react';
import { answersOf } from './FilterBar.logic';
import type { Filter } from './FilterBar.types';
import { QuestionMenu } from './QuestionMenu';
import { TakeOff } from './TakeOff';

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
