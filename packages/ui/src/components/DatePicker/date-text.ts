import type { TranslatedText } from '@raylinea/contracts';
import type { MarketFormat } from '../../utils/format';
import { asRange, asSet, parse } from './calendar-grid';
import type {
  CalendarValue,
  CalendarWords,
  DatePickerProps,
  DatePickerWords,
  DayMarker,
} from './DatePicker.types';

/** What the picker's trigger shows: the active market's date, never a hand-spelled order. */
export function triggerText(
  mode: DatePickerProps['mode'],
  value: CalendarValue | undefined,
  mkt: MarketFormat,
  words: Pick<DatePickerWords, 'datesChosen'>,
): string {
  if (mode === 'range') {
    const range = asRange(value);
    if (range.from === null) {
      return '';
    }
    return `${mkt.date(range.from)} – ${range.to === null ? '…' : mkt.date(range.to)}`;
  }
  if (mode === 'set') {
    const set = asSet(value);
    return set.length === 0 ? '' : words.datesChosen(set.length);
  }
  const single = parse(typeof value === 'string' ? value : null);
  return single === null ? '' : mkt.date(single);
}

/** A day's whole fact as one accessible name — a marker's label is read out with its date. */
export function spokenDayOf(
  words: Pick<CalendarWords, 'day'>,
  spokenDate: string,
  marker: DayMarker | undefined,
  locked: boolean,
): TranslatedText {
  return words.day({ date: spokenDate, marker: marker?.label ?? null, locked });
}
