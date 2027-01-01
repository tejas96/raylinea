import compile from '@eloqnt/icu-minify/compile';
import { type MessageFormatElement, parse, TYPE } from '@formatjs/icu-messageformat-parser';
import type { Message } from '../src/prepared';

/** What a text asks for: words, a number, one of a few choices, or a tag round some of its words. */
export type Kind = 'text' | 'number' | 'tag' | readonly string[];
export type Values = Readonly<Record<string, Kind>>;

const NEVER: Partial<Record<TYPE, string>> = {
  [TYPE.date]: 'a date comes from the market: pass it as text',
  [TYPE.time]: 'a time comes from the market: pass it as text',
};

function kindOf(element: MessageFormatElement): Kind | null {
  switch (element.type) {
    case TYPE.argument:
      return 'text';
    case TYPE.number:
      if (element.style) throw new Error('a number has no style: money and units come as text');
      return 'number';
    case TYPE.plural:
      if (element.pluralType === 'ordinal') throw new Error('2nd, 3rd: write it another way');
      return 'number';
    case TYPE.select:
      return Object.keys(element.options).filter((option) => option !== 'other');
    case TYPE.tag:
      return 'tag';
    default: {
      const why = NEVER[element.type];
      if (why !== undefined) throw new Error(why);
      return null;
    }
  }
}

function inside(element: MessageFormatElement): MessageFormatElement[] {
  if (element.type === TYPE.tag) return element.children;
  if (element.type !== TYPE.plural && element.type !== TYPE.select) return [];
  return Object.values(element.options).flatMap((option) => option.value);
}

/** The values of a text. One used twice, as a number and as it stands, is a number. */
export function valuesOf(text: string): Values {
  const values: Record<string, Kind> = {};
  const read = (elements: readonly MessageFormatElement[]) => {
    for (const element of elements) {
      const kind = kindOf(element);
      if (kind !== null && 'value' in element && values[String(element.value)] !== 'number') {
        values[String(element.value)] = kind;
      }
      read(inside(element));
    }
  };
  read(parse(text));
  return values;
}

const sameKind = (a: Kind, b: Kind) => (Array.isArray(a) ? Array.isArray(b) : a === b);

/** The values that a reader sees in the line: not one that only chooses between words. */
function shownIn(text: string): ReadonlySet<string> {
  const shown = new Set<string>();
  const read = (elements: readonly MessageFormatElement[], counted: string | null) => {
    for (const element of elements) {
      if (element.type === TYPE.pound && counted !== null) shown.add(counted);
      if (
        element.type === TYPE.argument ||
        element.type === TYPE.number ||
        element.type === TYPE.tag
      ) {
        shown.add(element.value);
      }
      read(inside(element), element.type === TYPE.plural ? element.value : counted);
    }
  };
  read(parse(text), null);
  return shown;
}

/** What the English shows and its translation lost. A language may need no plural, so that is no loss. */
export function lost(english: string, text: string): string[] {
  const own = shownIn(text);
  return [...shownIn(english)]
    .filter((name) => !own.has(name))
    .map((name) => `{${name}} is lost (after an apostrophe it is read as plain text: write ’)`);
}

/** What a translation asks for that its English does not give. */
export function misfits(english: Values, own: Values): string[] {
  return Object.entries(own).flatMap(([name, kind]) => {
    const given = english[name];
    if (given === undefined) return [`{${name}} is not in the English`];
    // A number written plainly is made a number below.
    if (sameKind(given, kind) || (given === 'number' && kind === 'text')) return [];
    return [`{${name}} is used in another way than in the English`];
  });
}

/** U+2068 and U+2069: what stands between them keeps its own direction. */
const held = (value: string) => `\u2068${value}\u2069`;
const PLAIN = /\{\s*(\w+)\s*\}/g;

/**
 * A text as the app reads it. A number written plainly becomes one, so it is printed the market's way.
 * In a right-to-left language each plain value is held apart, so a phone number in the line stays right.
 */
export function prepared(text: string, english: Values, dir: 'ltr' | 'rtl'): Message {
  const ready = text.replace(PLAIN, (whole, name: string) => {
    if (english[name] === 'number') return `{${name}, number}`;
    return dir === 'rtl' && english[name] === 'text' ? held(whole) : whole;
  });
  return compile(ready);
}
