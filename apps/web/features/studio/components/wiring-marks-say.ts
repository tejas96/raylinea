import type { WiringMarkSaid, WiringMoves } from '@raylinea/data/react';
import type { StudioCanvasWords, WiringFigures } from '@raylinea/i18n';
import type { ShellGlyphName } from '@raylinea/ui';

/** What a mark of the wiring says, shows and opens (`T-M05-006`, boards `A2`, `A3`, `E46`). */

type Words = StudioCanvasWords['wiring'];
type Boxes = Extract<WiringMarkSaid, { readonly of: 'box' }>;

/** From so many inverters a tag has the number alone. */
const NUMBERS_FROM = 4;

/** "20 kW" alone, "1 · 10 kW" of two or three, "4" of more, "2 × 10 kW" of those that stand as one. */
function boxText({ boxes, all, inside }: Boxes, { marks }: Words, say: WiringFigures): string {
  const [first] = boxes;
  if (first === undefined) return '';
  const kw = first.kw === null ? null : say.kw(first.kw);
  if (boxes.length > 1) {
    const same = kw !== null && boxes.every((box) => box.kw === first.kw);
    return same ? marks.many(boxes.length, kw) : marks.inverters(boxes.length);
  }
  if (all >= NUMBERS_FROM) return String(first.nth);
  const name = all > 1 || kw === null ? marks.one(first.nth, kw) : kw;
  return inside ? marks.inside(name) : name;
}

/** The words of a mark. A phone's string tag has its count alone: its circle says which string it is. */
export const wiringMarkSay =
  (words: Words, say: WiringFigures, phone: boolean) =>
  (said: WiringMarkSaid): string => {
    const { marks, place } = words;
    switch (said.of) {
      case 'string':
        return phone ? say.number(said.panels) : marks.panels(said.panels);
      case 'panel':
        return String(said.nth);
      case 'free':
        return marks.panels(said.panels);
      case 'box':
        return boxText(said, words, say);
      case 'thing':
        return marks.thing(said.what, said.guess);
      case 'pit':
        return place.earth.pit(said.earthed);
      case 'sun':
        return marks.sun(said.hours);
      case 'no':
        return place.no(said.why);
      case 'dot':
        return '';
    }
  };

const GLYPHS: Partial<Record<WiringMarkSaid['of'], ShellGlyphName>> = {
  ...{ free: 'unplug', box: 'inverter', sun: 'sun', no: 'alert-triangle', pit: 'bolt' },
};

/** Its picture; a string's is its own circle with its number. */
export function wiringMarkGlyph(said: WiringMarkSaid): ShellGlyphName | null {
  if (said.of === 'thing') return said.what === 'meter' ? 'meter' : 'box';
  return GLYPHS[said.of] ?? null;
}

/** What a press on a mark does, with the words a screen reader says; `null`: the press goes to the house. */
export function wiringMarkAct(
  said: WiringMarkSaid,
  text: string,
  { marks }: Words,
  moves: WiringMoves,
): { readonly label: string; readonly press: () => void } | null {
  switch (said.of) {
    case 'string':
      return {
        label: marks.openString(said.nth, said.panels),
        press: () => moves.openString(said.id),
      };
    case 'free':
      return { label: marks.openFree(said.panels), press: moves.openFree };
    case 'box': {
      const [first] = said.boxes;
      const alone = said.boxes.length === 1 && first !== undefined;
      return {
        label: marks.open(text),
        press: () => (alone ? moves.openBox(first.id) : moves.openInverters()),
      };
    }
    case 'thing':
      return { label: marks.move(text), press: () => moves.openMove(said.thing) };
    default:
      return null;
  }
}
