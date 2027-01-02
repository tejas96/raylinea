import type { ColumnFilter } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { useFormat } from '../LanguageProvider/use-format';
import type { ConditionColumn } from './Conditions.types';

const MORE = 2;

/** What is asked of a column, in the few words of its button. */
export function useSaid(): (column: ConditionColumn, filter: ColumnFilter) => string {
  const t = useT();
  const format = useFormat();
  const endOf = (column: ConditionColumn, end: string | null) => {
    if (end === null) return null;
    if (column.kind === 'days') return format.date(end);
    if (column.kind !== 'number') return end;
    const typed = column.typedOf === undefined ? Number(end) : column.typedOf(end);
    if (column.currency === true) return format.money(typed);
    return column.unit === undefined ? format.number(typed) : format.withUnit(typed, column.unit);
  };
  const rangeOf = (column: ConditionColumn, from: string | null, to: string | null) => {
    const span =
      column.kind === 'days' &&
      column.spans.find((each) => each.from === from && each.to === to)?.label;
    if (span) return span;
    const ends = { from: endOf(column, from) ?? '', to: endOf(column, to) ?? '' };
    if (from === null) return t('conditions.upTo', ends);
    return to === null ? t('conditions.from', ends) : t('conditions.between', ends);
  };
  const picked = (column: ConditionColumn, values: readonly string[]) => {
    const options = column.kind === 'pick' ? column.options : [];
    const names = values.flatMap(
      (value) => options.find((option) => option.value === value)?.label ?? [],
    );
    return values.length > MORE || names.length < values.length
      ? t('filter.many', { count: values.length })
      : names.join(', ');
  };
  return (column, filter) => {
    if (!('value' in filter || 'values' in filter || 'from' in filter)) {
      return filter.is === 'empty' ? t('conditions.empty') : t('conditions.filled');
    }
    if (filter.is === 'between') return rangeOf(column, filter.from, filter.to);
    if (filter.is === 'anyOf') return picked(column, filter.values);
    const { value } = filter;
    if (filter.is === 'contains') return t('conditions.saidHas', { value });
    if (filter.is === 'equals') return t('conditions.saidIs', { value });
    return t('conditions.saidStarts', { value });
  };
}
