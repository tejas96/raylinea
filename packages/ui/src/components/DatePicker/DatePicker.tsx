import { type Before, late } from '../../primitives/late';
import { DateField } from './DateField';
import type { DatePickerProps } from './DatePicker.types';

const DateBefore: Before<DatePickerProps> = ({ hold, start, ...field }) => (
  <DateField
    {...field}
    open={false}
    opener={{ ref: hold, 'aria-haspopup': 'dialog', 'aria-expanded': false, onClick: start }}
  />
);

/**
 * A field that opens the calendar over the page. The date it shows is the active market's — "12 Mar
 * 2026" in one, that market's own order and language in another. A date chosen closes it.
 */
export const DatePicker = late<DatePickerProps>(
  () => import('./OpenedDatePicker').then((file) => file.OpenedDatePicker),
  DateBefore,
);
