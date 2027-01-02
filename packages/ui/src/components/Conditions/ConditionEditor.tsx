import type { ColumnFilter } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { useEffect, useRef, useState } from 'react';
import { Checkbox } from '../../shadcn/checkbox';
import { Chip } from '../Chip/Chip';
import { DatePicker } from '../DatePicker/DatePicker';
import { toggled } from '../FilterBar/FilterBar.logic';
import { Input } from '../Input/Input';
import { NumberField } from '../NumberField/NumberField';
import type { ConditionColumn } from './Conditions.types';

type Filter = ColumnFilter;
interface EditorProps<Column = ConditionColumn> {
  readonly column: Column;
  readonly filter: Filter | null;
  readonly onChange: (filter: Filter | null) => void;
}
type Of<Kind extends ConditionColumn['kind']> = EditorProps<
  Extract<ConditionColumn, { kind: Kind }>
>;

/** How one column is asked: by letters, by a range, by some of its values or by days. */
export function ConditionEditor({ column, ...rest }: EditorProps) {
  if (column.kind === 'text') return <TextEditor column={column} {...rest} />;
  return (
    <div className="flex flex-col gap-3">
      {column.kind === 'number' ? <NumberEditor column={column} {...rest} /> : null}
      {column.kind === 'pick' ? <PickEditor column={column} {...rest} /> : null}
      {column.kind === 'days' ? <DaysEditor column={column} {...rest} /> : null}
      <div className="flex flex-wrap gap-2">
        <Presence column={column} {...rest} />
      </div>
    </div>
  );
}

/** Whether the column says anything at all. */
function Presence({ column: { key }, filter, onChange }: EditorProps) {
  const t = useT();
  return (['filled', 'empty'] as const).map((is) => (
    <Chip
      key={is}
      active={filter?.is === is}
      onClick={() => onChange(filter?.is === is ? null : { field: key, is })}
    >
      {t(`conditions.${is}`)}
    </Chip>
  ));
}

const TEXT_WAYS = ['contains', 'equals', 'startsWith'] as const;
type TextWay = (typeof TEXT_WAYS)[number];
const isTextWay = (is: string | undefined): is is TextWay => TEXT_WAYS.some((each) => each === is);

/** The list waits for a pause in the typing. */
const PAUSE_MS = 300;

function TextEditor({ column, filter, onChange }: Of<'text'>) {
  const t = useT();
  const [way, setWay] = useState<TextWay>(isTextWay(filter?.is) ? filter.is : 'contains');
  const [typed, setTyped] = useState(filter !== null && 'value' in filter ? filter.value : '');
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(pause.current), []);
  const ask = (is: TextWay, value: string) =>
    onChange(value.trim() === '' ? null : { field: column.key, is, value: value.trim() });
  const isPresence = filter?.is === 'empty' || filter?.is === 'filled';
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {TEXT_WAYS.map((each) => (
          <Chip
            key={each}
            active={!isPresence && way === each}
            onClick={() => {
              setWay(each);
              clearTimeout(pause.current);
              ask(each, typed);
            }}
          >
            {t(`conditions.${each}`)}
          </Chip>
        ))}
        <Presence column={column} filter={filter} onChange={onChange} />
      </div>
      {isPresence ? null : (
        <Input
          label={t('conditions.text')}
          value={typed}
          onChange={(value) => {
            setTyped(value);
            clearTimeout(pause.current);
            pause.current = setTimeout(() => ask(way, value), PAUSE_MS);
          }}
        />
      )}
    </div>
  );
}

const endsOf = (filter: Filter | null) =>
  filter?.is === 'between' ? { from: filter.from, to: filter.to } : { from: null, to: null };

function NumberEditor({ column, filter, onChange }: Of<'number'>) {
  const t = useT();
  const { key, unit, currency, keptOf = String, typedOf = Number } = column;
  const ends = endsOf(filter);
  const set = (part: Partial<typeof ends>) => {
    const next = { ...ends, ...part };
    onChange(
      next.from === null && next.to === null ? null : { field: key, is: 'between', ...next },
    );
  };
  const field = (end: 'from' | 'to') => {
    const kept = ends[end];
    return (
      <NumberField
        label={end === 'from' ? t('conditions.least') : t('conditions.most')}
        unit={unit}
        currency={currency}
        steppers={false}
        min={0}
        precision={2}
        commits="as-typed"
        value={kept === null ? undefined : typedOf(kept)}
        onCommit={(typed) => set({ [end]: keptOf(typed) })}
        onClear={() => set({ [end]: null })}
      />
    );
  };
  return (
    <div className="grid grid-cols-2 gap-2">
      {field('from')}
      {field('to')}
    </div>
  );
}

function PickEditor({ column, filter, onChange }: Of<'pick'>) {
  const t = useT();
  const chosen = filter?.is === 'anyOf' ? filter.values : [];
  const pick = (value: string) => {
    const values = [...toggled(chosen, value)];
    onChange(values.length === 0 ? null : { field: column.key, is: 'anyOf', values });
  };
  const { finds, options } = column;
  const [typed, setTyped] = useState('');
  return (
    <div className="flex flex-col gap-2">
      {finds === undefined ? null : (
        <Input
          label={finds.placeholder}
          value={typed}
          onChange={(value) => {
            setTyped(value);
            finds.onQuery(value.trim());
          }}
        />
      )}
      <div className="-mx-1 flex max-h-64 flex-col overflow-y-auto px-1">
        {options.length === 0 ? (
          <p className="m-0 py-2 text-sm text-muted-foreground">{t('conditions.noValues')}</p>
        ) : null}
        {options.map(({ value, label, count }) => (
          <label
            key={value}
            htmlFor={`condition-${column.key}-${value}`}
            className="flex min-h-control-sm cursor-pointer items-center gap-2.5 text-sm text-foreground"
          >
            <Checkbox
              id={`condition-${column.key}-${value}`}
              checked={chosen.includes(value)}
              onCheckedChange={() => pick(value)}
            />
            <span className="min-w-0 flex-1 wrap-break-word">{label}</span>
            {count === undefined ? null : (
              <span className="text-xs text-placeholder tabular-nums">{count}</span>
            )}
          </label>
        ))}
      </div>
    </div>
  );
}

function DaysEditor({ column, filter, onChange }: Of<'days'>) {
  const t = useT();
  const { key, spans } = column;
  const ends = endsOf(filter);
  const isAsked = filter?.is === 'between';
  const set = (next: typeof ends) =>
    onChange(
      next.from === null && next.to === null ? null : { field: key, is: 'between', ...next },
    );
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {spans.map(({ key: name, label, from, to }) => {
          const isOn = isAsked && ends.from === from && ends.to === to;
          return (
            <Chip
              key={name}
              active={isOn}
              onClick={() => set(isOn ? { from: null, to: null } : { from, to })}
            >
              {label}
            </Chip>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <DatePicker
          label={t('conditions.fromDay')}
          value={ends.from ?? undefined}
          max={ends.to ?? undefined}
          onChange={(from) => set({ ...ends, from })}
        />
        <DatePicker
          label={t('conditions.toDay')}
          value={ends.to ?? undefined}
          min={ends.from ?? undefined}
          onChange={(to) => set({ ...ends, to })}
        />
      </div>
    </>
  );
}
