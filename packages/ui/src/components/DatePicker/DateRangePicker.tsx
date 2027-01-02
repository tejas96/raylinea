import { type Before, late } from '../../primitives/late';
import type { DateRangePickerProps } from './DatePicker.types';
import { RangeDays } from './RangeDays';

const RangeBefore: Before<DateRangePickerProps> = ({ hold, start, ...field }) => (
  <RangeDays
    {...field}
    open={false}
    opener={{ ref: hold, 'aria-haspopup': 'dialog', 'aria-expanded': false, onClick: start }}
  />
);

export const DateRangePicker = late<DateRangePickerProps>(
  () => import('./OpenedRange').then((file) => file.OpenedRange),
  RangeBefore,
);
