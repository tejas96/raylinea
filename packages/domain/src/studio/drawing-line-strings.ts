import { contactSymbol, contactsLinked, fuseSymbol } from './drawing-contacts';
import type { LinePart } from './drawing-electric';
import { sizeWithin } from './drawing-letters';
import type { StringsAt } from './drawing-line-alike';
import {
  BALL_LEFT,
  BRANCH_AT,
  ballsDrawn,
  cableTag,
  type LineDrawing,
  surgeAt,
  symbols,
  wires,
} from './drawing-line-hand';
import {
  COMBINER_H,
  LINE_LETTERS as LETTERS,
  type LinePlaced,
  NAME_H,
  numbersBrief,
  PANELS_APART,
  type SourcePlaced,
  stringsHead,
} from './drawing-line-room';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, wordsAmid, wordsDrawn } from './drawing-pen';
import {
  boardBox,
  converterSymbol,
  panelSymbol,
  SYMBOL_H,
  surgeBeside,
  wire,
} from './drawing-symbols';

/** The panels' side of the single line diagram: strings, combiners, and the DC boxes before the inverters. */

/** A combiner: the strings' fuses, the switch, the SPD. */
function combinerDrawn(
  { combinerParts, combiners }: StringsAt,
  [x, y]: Spot,
  drawing: LineDrawing,
): readonly SheetMark[] {
  const [left, wide] = [x - 14, 36];
  const says = drawing.words.combiners(combiners.length === 0 ? null : numbersBrief(combiners, 1));
  const fuse = y + NAME_H;
  const contact = fuse + SYMBOL_H.fuse;
  return [
    ...marksOf('board', [boardBox({ x: left, y, w: wide, h: COMBINER_H })]),
    ...marksOf('name', [
      wordsDrawn(says, [x + 1.8, y + 4], sizeWithin(says, LETTERS.under, 17), {
        bold: true,
      }),
    ]),
    ...wires([wire(x, y, fuse)]),
    ...symbols([...fuseSymbol([x, fuse]), ...contactSymbol([x, contact], 'isolator')]),
    ...ballsDrawn(combinerParts, [left, y], drawing),
    ...symbols(surgeBeside([x, contact], BRANCH_AT)),
    ...wires([wire(x, contact + SYMBOL_H.contact, y + COMBINER_H)]),
  ];
}

/** What stands under the panels of a line, and how far down that reaches. */
function underPanels(
  { source }: SourcePlaced,
  { strings, x }: LinePlaced,
  drawing: LineDrawing,
): { readonly marks: readonly SheetMark[]; readonly y: number } {
  let y = drawing.rows.under;
  const marks: SheetMark[] = [];
  const unit = (part: LinePart | null, to: 'dc' | 'ac') => {
    const room = { x: x - 4, y: y + 1.5, w: 8, h: SYMBOL_H.unit - 1.5 };
    marks.push(...wires([wire(x, y, y + 1.5)]), ...symbols(converterSymbol(room, 'dc', to)));
    marks.push(...ballsDrawn([part], [x - 7.4, y + 5], drawing));
    y += SYMBOL_H.unit;
  };
  if (source.is === 'line') unit(source.itself, 'ac');
  if (strings.optimised) unit(drawing.optimiser, 'dc');
  if (strings.atPanels) {
    marks.push(...wires([wire(x, y, y + 1)]), ...surgeAt([x, y + 1], drawing.atPanels, drawing));
  }
  if (strings.combinerParts.length > 0) {
    const top = drawing.rows.strings - COMBINER_H;
    marks.push(...wires([wire(x, y, top)]), ...cableTag(strings.nths, [x, (y + top) / 2]));
    marks.push(...combinerDrawn(strings, [x, top], drawing));
    y = top + COMBINER_H;
  }
  return { marks, y };
}

/** Some strings from their name to the foot of what stands under them. */
export function stringsDrawn(
  placed: SourcePlaced,
  line: LinePlaced,
  drawing: LineDrawing,
): readonly SheetMark[] {
  const { x, strings } = line;
  const { rows, words } = drawing;
  const [head, count] = stringsHead(placed.source, strings, words);
  const top = rows.panels;
  const second = top + SYMBOL_H.panel + PANELS_APART;
  const under = underPanels(placed, line, drawing);
  return [
    ...marksOf('name', [
      wordsAmid(head, [x, top - 6.6], LETTERS.head, { bold: true }),
      wordsAmid(count, [x, top - 2.4], LETTERS.under, { ink: 'soft' }),
    ]),
    ...symbols([
      ...panelSymbol([x, top]),
      ...(rows.tight
        ? []
        : [
            linesDrawn(
              'ink',
              0.35,
              [
                [
                  [x, top + SYMBOL_H.panel],
                  [x, second],
                ],
              ],
              true,
            ),
            ...panelSymbol([x, second]),
          ]),
    ]),
    ...under.marks,
    ...wires([wire(x, under.y, rows.strings)]),
  ];
}

/** The dashed links between the contacts of the strings on one input. */
function linksOf(lines: readonly LinePlaced[], y: number): readonly DrawingMark[] {
  return lines.slice(1).flatMap(({ strings, x }, i) => {
    const before = lines[i];
    const same = strings.input !== null && before?.strings.input === strings.input;
    return same ? [contactsLinked([before.x, y], [x, y])] : [];
  });
}

/** The DC box before an inverter: a fuse for each string that needs one, the isolators, the SPDs. */
function dcBoxDrawn({ source, lines }: SourcePlaced, drawing: LineDrawing): readonly SheetMark[] {
  const { rows, words } = drawing;
  const { made } = source;
  const [first, last] = [lines[0], lines.at(-1)];
  if (made?.isolator == null || first === undefined || last === undefined) return [];
  const [left, right] = [first.x - 14, last.x + (last.strings.first ? 17 : 5)];
  const y = rows.dcdb;
  const fuse = y + NAME_H;
  const contact = fuse + (made.fuse === null ? 0 : SYMBOL_H.fuse);
  const surge = rows.tight ? contact : contact + SYMBOL_H.contact;
  const end = rows.door - 1;
  const fused = lines.find(({ strings }) => strings.fused) ?? first;
  return [
    ...marksOf('board', [boardBox({ x: left, y, w: right - left, h: end - y })]),
    ...marksOf('name', [
      wordsDrawn(words.dcBox, [left + 1.8, y + 4], sizeWithin(words.dcBox, LETTERS.beside, 11), {
        bold: true,
      }),
    ]),
    ...lines.flatMap(({ x, strings }) => [
      ...wires([
        wire(x, y, strings.fused ? fuse : contact),
        wire(x, contact + SYMBOL_H.contact, rows.door),
      ]),
      ...symbols([
        ...(strings.fused ? fuseSymbol([x, fuse]) : []),
        ...contactSymbol([x, contact], 'isolator'),
      ]),
      ...(strings.first ? surgeAt([x, surge], made.surge, drawing) : []),
    ]),
    ...symbols(linksOf(lines, contact)),
    ...ballsDrawn([made.fuse], [fused.x - BALL_LEFT, fuse + 4], drawing),
    ...ballsDrawn([made.isolator], [first.x - BALL_LEFT, contact + 4.4], drawing),
  ];
}

/** Each string's way from the panels to its inverter. */
export function waysIn(placed: SourcePlaced, drawing: LineDrawing): readonly SheetMark[] {
  const { rows } = drawing;
  const { lines, source } = placed;
  const { made } = source;
  const boxed = made?.isolator != null;
  const door = made?.door ?? null;
  const doorEnd = rows.door + SYMBOL_H.contact;
  const [first] = lines;
  return [
    ...lines.flatMap(({ x, strings }) => [
      ...wires([
        wire(x, rows.strings, boxed ? rows.dcdb : rows.door),
        wire(x, door === null ? rows.door : doorEnd, rows.inverter),
      ]),
      ...cableTag(strings.marks, [x, (rows.strings + rows.dcdb) / 2]),
      ...(door === null ? [] : symbols(contactSymbol([x, rows.door], 'isolator'))),
    ]),
    ...(door === null || first === undefined
      ? []
      : [
          ...symbols(linksOf(lines, rows.door)),
          ...ballsDrawn([door], [first.x - BALL_LEFT, rows.door + 4.4], drawing),
        ]),
    ...dcBoxDrawn(placed, drawing),
  ];
}
