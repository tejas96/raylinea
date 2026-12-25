'use client';
import type { BomLine } from '@raylinea/domain';
import type { BomFigures, StudioCanvasWords } from '@raylinea/i18n';
import { Text } from '@raylinea/ui';

type BomWords = StudioCanvasWords['bom'];

interface LineFacts {
  readonly line: BomLine;
  readonly words: BomWords;
  readonly say: BomFigures;
}

/** What it is called, over the facts that a buyer compares. */
function Named({ line, words, say }: LineFacts) {
  const spec = words.spec(line, say);
  return (
    <>
      <span className="hg-bom-name">{words.name(line.name, say)}</span>
      {spec === null ? null : <small>{spec}</small>}
    </>
  );
}

/** A line of the BOM as a row of the laptop's table. */
export function BomRow(facts: LineFacts) {
  const { line, words, say } = facts;
  return (
    <tr>
      <td />
      <th scope="row">
        <Named {...facts} />
      </th>
      <td data-of="count">{say.number(line.qty)}</td>
      <td data-of="count">
        {line.wastage > 0 ? (
          say.number(line.wastage)
        ) : (
          <>
            <span aria-hidden="true">–</span>
            <Text spokenOnly>{words.none}</Text>
          </>
        )}
      </td>
      <td data-of="order">{say.number(line.order)}</td>
      <td>{words.unit(line.unit, line.order)}</td>
    </tr>
  );
}

/** The same line on a phone, one block: "86 + 9 = 95 m" where more is bought than the drawing needs. */
export function BomItem(facts: LineFacts) {
  const { line, words, say } = facts;
  const sum = line.wastage > 0 ? `${say.number(line.qty)} + ${say.number(line.wastage)} = ` : '';
  return (
    <li className="hg-bom-item">
      <Named {...facts} />
      <span className="hg-bom-sum">
        {sum}
        {say.number(line.order)} {words.unit(line.unit, line.order)}
      </span>
    </li>
  );
}
