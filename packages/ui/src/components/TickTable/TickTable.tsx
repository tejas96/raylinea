import { useT } from '@raylinea/i18n/react';
import { Checkbox } from '../../shadcn/checkbox';
import type { TickTableProps } from './TickTable.types';

const CELL = 'w-20 px-1 text-center sm:w-28';

/** A row to a thing and a column to a way. Each box says both names to a screen reader. */
export function TickTable({ label, columns, rows, onTick }: TickTableProps) {
  const t = useT();
  return (
    <table aria-label={label} className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-0 border-b border-solid border-border">
          <td />
          {columns.map(({ key, label: name, offReason }) => (
            <th
              key={key}
              scope="col"
              className={`${CELL} pb-3 align-top font-medium text-foreground`}
            >
              {name}
              {offReason === undefined ? null : (
                <span className="block font-normal text-pretty text-muted-foreground">
                  {offReason}
                </span>
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.key}
            className="border-0 border-b border-solid border-border last:border-b-0"
          >
            <th
              scope="row"
              className="py-3 pe-4 text-start font-normal text-pretty text-foreground"
            >
              {row.label}
            </th>
            {columns.map((column) => (
              <td key={column.key} className={`${CELL} align-middle`}>
                <Checkbox
                  className="mx-auto after:absolute after:-inset-3 after:content-['']"
                  checked={row.on.includes(column.key)}
                  disabled={column.offReason !== undefined}
                  aria-label={t('tick.of', { row: row.label, column: column.label })}
                  onCheckedChange={() => onTick(row.key, column.key)}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
