import type { ColumnFilter } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { useRef } from 'react';
import { TakeOff } from '../FilterBar/TakeOff';
import { ConditionMenu } from './ConditionMenu';
import type { ConditionColumn, ConditionsProps } from './Conditions.types';
import { useSaid } from './use-said';

/** One button opens the columns; each answer stands beside it as a button of its own. */
export function Conditions({ columns, chosen, onChange, onOpen }: ConditionsProps) {
  const t = useT();
  const asked = chosen.flatMap((filter) => {
    const column = columns.find(({ key }) => key === filter.field);
    return column === undefined ? [] : [{ column, filter }];
  });
  return (
    <>
      {asked.map(({ column, filter }) => (
        <Asked key={column.key} {...{ column, filter, onChange, onOpen }} />
      ))}
      <ConditionMenu
        columns={columns}
        chosen={chosen}
        onChange={onChange}
        onOpen={onOpen}
        question={asked.length === 0 ? t('conditions.open') : t('conditions.more')}
        answer={null}
      />
    </>
  );
}

interface AskedProps extends Pick<ConditionsProps, 'onChange' | 'onOpen'> {
  readonly column: ConditionColumn;
  readonly filter: ColumnFilter;
}

function Asked({ column, filter, onChange, onOpen }: AskedProps) {
  const t = useT();
  const said = useSaid();
  const place = useRef<HTMLSpanElement>(null);
  const takeOff = () => {
    // The button goes with its answer: the keyboard goes on to what stands after it.
    const next = place.current?.nextElementSibling;
    (next instanceof HTMLButtonElement ? next : next?.querySelector('button'))?.focus({
      preventScroll: true,
    });
    onChange(column.key, null);
  };
  return (
    <span ref={place} className="relative inline-flex max-w-full">
      <ConditionMenu
        columns={[column]}
        chosen={[filter]}
        onChange={onChange}
        onOpen={onOpen}
        question={column.label}
        answer={said(column, filter)}
        only={column.key}
      />
      <TakeOff label={t('filter.takeOff', { filter: column.label })} onPress={takeOff} />
    </span>
  );
}
