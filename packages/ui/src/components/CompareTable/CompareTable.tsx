import type { TranslatedText } from '@raylinea/contracts';

export interface CompareLine {
  readonly key: string;
  /** A field's name — words, or one that this app does not know yet. */
  readonly name: string;
  /** Both are facts as a person reads them. */
  readonly from: string;
  readonly to: string;
}

export interface CompareTableProps {
  readonly label: TranslatedText;
  readonly before: TranslatedText;
  readonly after: TranslatedText;
  readonly lines: readonly CompareLine[];
}

const CELL = 'w-1/2 py-2 pe-4 text-start align-top [overflow-wrap:anywhere]';

/** **What was, beside what is**: a field to two cells, its name over both so a long value has room. */
export function CompareTable({ label, before, after, lines }: CompareTableProps) {
  return (
    <table aria-label={label} className="w-full table-fixed border-collapse text-sm">
      <thead>
        <tr className="border-0 border-b border-solid border-border text-muted-foreground">
          <th scope="col" className={`${CELL} font-normal`}>
            {before}
          </th>
          <th scope="col" className={`${CELL} font-normal`}>
            {after}
          </th>
        </tr>
      </thead>
      {lines.map(({ key, name, from, to }) => (
        <tbody key={key} className="border-0 border-b border-solid border-border last:border-b-0">
          <tr>
            <th scope="rowgroup" colSpan={2} className="pt-3 text-start font-medium">
              {name}
            </th>
          </tr>
          <tr>
            <td className={`${CELL} text-muted-foreground`}>{from}</td>
            <td className={`${CELL} text-foreground`}>{to}</td>
          </tr>
        </tbody>
      ))}
    </table>
  );
}
