import type { PaperSum } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';

/** A sum of the paper as the last row of a table, each figure under the column it is of. */
export function PaperSumRow({
  sum,
  under,
  grand = false,
}: {
  sum: PaperSum;
  /** Which figure stands under each column; `undefined`: none does. */
  under: readonly (keyof Pick<PaperSum, 'amount' | 'tax' | 'total'> | undefined)[];
  /** One of the whole paper, and not of a group. */
  grand?: boolean;
}) {
  const { moneyPlain } = useFormat();
  const first = under.findIndex((part) => part !== undefined);
  return (
    <tr data-grand={grand}>
      <th scope="row" colSpan={first}>
        {sum.name}
        {sum.lacks === null ? null : <span className="hg-paper-missing"> {sum.lacks}</span>}
      </th>
      {under.slice(first).map((part, at) => {
        const figure = part === undefined ? null : sum[part];
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: a paper's columns never move
          <td key={at} data-figure>
            {figure === null ? null : moneyPlain(figure)}
          </td>
        );
      })}
    </tr>
  );
}
