import type { TranslatedText } from '@raylinea/contracts';
import { useFormat } from '../LanguageProvider/use-format';

interface MonthBarsProps {
  /** What the months count: its spoken name. */
  readonly label: TranslatedText;
  /** January first; `null` for a month that nobody wrote down. */
  readonly values: readonly (number | null)[];
  readonly unit: string;
}

const WHOLE = 100;

/** Twelve months in the height of a line: when much is used, and when little. */
export function MonthBars({ label, values, unit }: MonthBarsProps) {
  const format = useFormat();
  const names = format.monthNames('long');
  const most = Math.max(1, ...values.map((value) => value ?? 0));
  return (
    <ol aria-label={label} className="m-0 flex h-8 w-32 list-none items-end gap-0.5 p-0">
      {names.map((name, month) => {
        const value = values[month] ?? null;
        return (
          <li
            key={name}
            className="flex-1 rounded-2xs bg-muted-foreground"
            style={{ height: `${value === null ? 0 : (value / most) * WHOLE}%` }}
          >
            <span className="rl-spoken-only">
              {`${name}: ${value === null ? '' : format.withUnit(value, unit)}`}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
