import type { WiringMark, WiringMarkSaid, WiringMoves } from '@raylinea/data/react';
import type { StudioCanvasWords, WiringFigures } from '@raylinea/i18n';
import type { ShellGlyphName } from '@raylinea/ui';

/** What a mark of the wiring says, shows and opens. */

type Words = StudioCanvasWords['wiring'];
type Boxes = Extract<WiringMarkSaid, { readonly of: 'box' }>;

/** "20 kW" alone, "1 · 10 kW" of two or three, "4" of more, "2 × 10 kW" of those that stand as one. */
function boxText(
  { boxes, all, number, beside }: Boxes,
  { marks, place }: Words,
  say: WiringFigures,
): string {
  const [first] = boxes;
  if (first === undefined) return '';
  const kw = first.kw === null ? null : say.kw(first.kw);
  if (boxes.length > 1) {
    const same = kw !== null && boxes.every((box) => box.kw === first.kw);
    return same ? marks.many(boxes.length, kw) : marks.inverters(boxes.length);
  }
  if (beside) return place.what.box(first.nth);
  if (number) return say.number(first.nth);
  return all > 1 || kw === null ? marks.one(first.nth, kw) : kw;
}

/** "Meter"; "5 kWh" of a battery; "DCDB 2"; "Board 1: 20 inverters" of one of a big site's boards. */
function thingText(
  { what, guess, holds }: Extract<WiringMarkSaid, { readonly of: 'thing' }>,
  { marks, big }: Words,
  say: WiringFigures,
): string {
  if (holds === null) return marks.thing(what, guess, say);
  if ('kwh' in holds)
    return holds.kwh === null ? marks.thing(what, false, say) : say.kwh(holds.kwh);
  if ('before' in holds) return marks.nth(marks.thing(what, guess, say), holds.before);
  return big.tag(holds.nth, holds.boxes);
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
      case 'box': {
        const name = boxText(said, words, say);
        const inside = said.boxes.filter((box) => box.inside).length;
        return inside > 0 && name !== '' ? marks.inside(name, said.boxes.length, inside) : name;
      }
      case 'thing':
        return thingText(said, words, say);
      case 'pit':
        return place.earth.pit(said.earthed);
      case 'sun':
        return marks.sun(said.hours);
      case 'no':
        return place.no(said.why);
      case 'pin':
        return said.name;
      case 'shade':
        return words.shade.tag;
      case 'part':
      case 'dot':
        return '';
    }
  };

const GLYPHS: Partial<Record<WiringMarkSaid['of'], ShellGlyphName>> = {
  ...{ free: 'unplug', box: 'inverter', sun: 'sun', no: 'alert-triangle', pit: 'bolt' },
  pin: 'pin',
  part: 'gauge',
};

/** Its picture; a string's is its own circle with its number. */
export function wiringMarkGlyph(said: WiringMarkSaid): ShellGlyphName | null {
  if (said.of === 'thing') {
    if (said.what === 'battery') return 'battery';
    return said.what === 'meter' || said.what === 'solar_meter' ? 'meter' : 'box';
  }
  // A number alone lies on its own case: that is its picture.
  if (said.of === 'box' && said.number && said.boxes.length === 1) return null;
  return GLYPHS[said.of] ?? null;
}

/** What a press on a mark does, with the words a screen reader says; `null`: the press goes to the house. */
export function wiringMarkAct(
  { said, opens, tone }: Pick<WiringMark, 'said' | 'opens' | 'tone'>,
  words: Words,
  say: WiringFigures,
  moves: WiringMoves,
): { readonly label: string; readonly press: () => void } | null {
  if (!opens) return null;
  const { marks } = words;
  switch (said.of) {
    case 'string':
      return {
        label: marks.openString(said.nth, said.panels, tone !== null),
        press: () => moves.openString(said.id, true),
      };
    case 'free':
      return { label: marks.openFree(said.panels), press: moves.openFree };
    case 'box': {
      const [first] = said.boxes;
      const alone = said.boxes.length === 1 && first !== undefined;
      return {
        label: marks.open(boxText(said, words, say)),
        press: () => (alone ? moves.openBox(first.id) : moves.openInverters(first?.id ?? null)),
      };
    }
    case 'thing': {
      const { holds } = said;
      // One of many boards opens with its inverters: which ones it holds is what a person looks for.
      if (holds !== null && 'nth' in holds) {
        const label = marks.open(thingText(said, words, say));
        return { label, press: () => moves.openBoard(holds.nth - 1) };
      }
      const { thing } = said;
      if (thing === null) return null;
      const numbered = holds !== null && 'before' in holds;
      return {
        label: marks.move(
          numbered ? thingText(said, words, say) : marks.thing(said.what, false, say),
        ),
        press: () => moves.openMove(thing),
      };
    }
    default:
      return null;
  }
}
