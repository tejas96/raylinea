'use client';
import type { BomMoves } from '@raylinea/data/react';
import type { ShownLine } from '@raylinea/domain';
import type { BomFigures, StudioCanvasWords } from '@raylinea/i18n';
import { Badge, Checkbox, Pressable, Text } from '@raylinea/ui';
import type { MouseEvent } from 'react';

export type BomWords = StudioCanvasWords['bom'];

/** What every line and every group of the window reads. */
export interface BomFacts {
  readonly words: BomWords;
  readonly say: BomFigures;
  /** The person may change it: a tick, and a card behind each line. */
  readonly may: boolean;
  readonly acts: Pick<BomMoves, 'act' | 'openLine' | 'startAdd' | 'addOption'>;
}

interface LineFacts extends BomFacts {
  readonly line: ShownLine;
}

/** What it is called, how it is not as the design has it, and the facts that a buyer compares. */
function Named({ line, words, say }: LineFacts) {
  const spec = words.spec(line, say);
  return (
    <>
      <span className="hg-bom-titled">
        <span className="hg-bom-name">{words.name(line, say)}</span>
        {line.labels.map((label) => {
          const { said, tone } = words.change.label(label, say);
          return (
            <Badge key={label.kind} tone={tone} density="functional">
              {said}
            </Badge>
          );
        })}
      </span>
      {spec === null ? null : <small>{spec}</small>}
    </>
  );
}

/** The name, which opens the line's card for a person who may change it. */
function Opener(facts: LineFacts) {
  const { line, may, acts } = facts;
  if (!may) return <Named {...facts} />;
  return (
    <Pressable className="hg-bom-open" onPress={() => acts.openLine(line.key)}>
      <Named {...facts} />
    </Pressable>
  );
}

/** Its tick: off, it stays in the list and is not bought. A line the design dropped has a question, no tick. */
function Tick({ line, words, say, may, acts }: LineFacts) {
  if (!may || line.from === 'gone') return null;
  return (
    <Checkbox
      ariaLabel={words.change.include(words.called(line, say))}
      checked={!line.words.off}
      onChange={(on) => acts.act({ do: 'off', to: !on }, line.key)}
    />
  );
}

/** A figure of the table; a dash where there is none, which a screen reader hears as a word. */
function Figure({ said, none }: { said: string | null; none: string }) {
  if (said !== null && said !== '') return said;
  return (
    <>
      <span aria-hidden="true">–</span>
      <Text spokenOnly>{none}</Text>
    </>
  );
}

/** A line of the BOM as a row of the laptop's table. */
export function BomRow(facts: LineFacts) {
  const { line, words, say, may, acts } = facts;
  const { none } = words;
  // Ordered in rolls, what the drawing needs is still in metres: each says its own unit.
  const inOwn = (count: number) =>
    line.holds === null || line.line === null
      ? say.number(count)
      : words.change.amount(count, line.line.unit, say);
  const onClick = ({ target }: MouseEvent) => {
    const control = target instanceof Element && target.closest('button, input, label') !== null;
    if (!control) acts.openLine(line.key);
  };
  return (
    <tr
      data-line={line.key}
      data-off={!line.counts}
      data-may={may}
      onClick={may ? onClick : undefined}
    >
      <td>
        <Tick {...facts} />
      </td>
      <th scope="row">
        <Opener {...facts} />
      </th>
      <td data-of="count">
        <Figure said={line.qty === null ? null : inOwn(line.qty)} none={none} />
      </td>
      <td data-of="count">
        <Figure said={line.wastage ? inOwn(line.wastage) : null} none={none} />
      </td>
      <td data-of="order">{say.number(line.order)}</td>
      <td>{words.unitOf(line, say)}</td>
      <td data-of="word">
        <Figure said={line.make} none={none} />
      </td>
      <td data-of="word">
        <Figure said={line.words.note ?? null} none={none} />
      </td>
    </tr>
  );
}

/**
 * "79 + 8 + 30 = ", before what is ordered: what the drawing needs, what is cut away, what a person adds. Of
 * what is ordered in rolls it says its own unit: "22 + 30 m = ".
 */
function sumOf(line: ShownLine, words: BomWords, { number }: BomFigures): string {
  const { qty, wastage, base, by, order, holds } = line;
  if (qty === null) return '';
  const extra = holds === null ? order - base : by;
  const parts = [
    ...(wastage ? [` + ${number(wastage)}`] : []),
    ...(extra === 0 ? [] : [extra > 0 ? ` + ${number(extra)}` : ` − ${number(-extra)}`]),
  ];
  const sum = `${number(qty)}${parts.join('')}`;
  if (holds !== null) return `${sum} ${words.unit(line.line.unit, base + by)} = `;
  return parts.length === 0 ? '' : `${sum} = `;
}

/** The same line on a phone, one block: "86 + 9 = 95 m" where more is bought than the drawing needs. */
export function BomItem(facts: LineFacts) {
  const { line, words, say } = facts;
  const said = [line.words.make, line.words.note].filter((word) => word !== undefined).join(', ');
  return (
    <li className="hg-bom-item" data-line={line.key} data-off={!line.counts} data-may={facts.may}>
      <Tick {...facts} />
      <div>
        <Opener {...facts} />
        <span className="hg-bom-sum">
          {sumOf(line, words, say)}
          {say.number(line.order)} {words.unitOf(line, say)}
        </span>
        {said === '' ? null : <small>{said}</small>}
      </div>
    </li>
  );
}
