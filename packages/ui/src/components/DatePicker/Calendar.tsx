import { type Before, late } from '../../primitives/late';
import { Spinner } from '../../shadcn/spinner';
import type { CalendarProps } from './DatePicker.types';

/** As high as the month that comes, so nothing under it moves. */
const CalendarBefore: Before<CalendarProps> = () => (
  <div className="grid h-[calc(var(--touch-min)*8)] place-items-center text-muted-foreground">
    <Spinner />
  </div>
);

/** One month. The market says the week's first day, and names the months and the days. */
export const Calendar = late<CalendarProps>(
  () => import('./MonthCalendar').then((file) => file.MonthCalendar),
  CalendarBefore,
);
