import type { PackLabel } from '../format/languages';
import type { AddressPack, AddressPart } from './pack';

/** An address as it is stored: a value for each part that was given. */
export type Address = Readonly<Record<string, string>>;

export type AddressProblem =
  | { readonly part: string; readonly reason: 'unknownPart' | 'unknownRegion' }
  | { readonly part: string; readonly reason: 'malformed'; readonly format: PackLabel };

function problemOf(pack: AddressPack, name: string, value: string): AddressProblem | null {
  const part = pack.parts.find((each) => each.name === name);
  if (part === undefined) return { part: name, reason: 'unknownPart' };
  // Taken out again: it is missing, as one that nobody gave.
  if (value.trim() === '') return null;
  if (part.kind === 'region') {
    const isKnown = pack.regions.some(({ code }) => code === value);
    return isKnown ? null : { part: name, reason: 'unknownRegion' };
  }
  if (part.pattern === null || new RegExp(part.pattern).test(value)) return null;
  return { part: name, reason: 'malformed', format: part.format ?? part.label };
}

/** What is wrong with the given parts. A part that is missing is not wrong: a form saves as it goes. */
export function addressProblems(pack: AddressPack, address: Address): readonly AddressProblem[] {
  return Object.entries(address).flatMap(([name, value]) => problemOf(pack, name, value) ?? []);
}

/** The required parts that are not there, for a paper that needs the whole address. */
export function missingAddressParts(pack: AddressPack, address: Address): readonly AddressPart[] {
  return pack.parts.filter(({ name, isRequired }) => isRequired && (address[name] ?? '') === '');
}

/** The parts that also mean something in another market's form, for a company that changes its country. */
export function addressIn(pack: AddressPack, address: Address): Address {
  return Object.fromEntries(
    Object.entries(address).filter(([name, value]) => problemOf(pack, name, value) === null),
  );
}

const TOKEN = /([^{}]*)\{(\w+)\}/g;

function printedLine(line: string, readPart: (name: string) => string): string {
  let printed = '';
  for (const [, before = '', name = ''] of line.matchAll(TOKEN)) {
    const value = readPart(name);
    if (value !== '') printed += printed === '' ? value : `${before}${value}`;
  }
  return printed;
}

/**
 * The address as the post of the country wants it, line by line, without the empty ones. A place that two
 * parts name, as a town and its district, is printed once.
 */
export function addressLines(pack: AddressPack, address: Address): readonly string[] {
  const printed = new Set<string>();
  const givenIn = (name: string) => {
    if (name !== 'regionName') return address[name]?.trim() ?? '';
    return pack.regions.find(({ code }) => code === address.region)?.name ?? '';
  };
  const readPart = (name: string) => {
    const value = givenIn(name);
    const place = value.toLowerCase();
    if (printed.has(place)) return '';
    printed.add(place);
    return value;
  };
  return pack.printed.map((line) => printedLine(line, readPart)).filter((line) => line !== '');
}

/** The post code and the town, as a map is asked for them: "94607 Oakland". The house is left out. */
export function placeTextOf(address: Address): string | null {
  const text = [address.postCode?.trim() ?? '', placeOf(address) ?? ''];
  return text.filter((part) => part !== '').join(' ') || null;
}

/** The lines of an address without a form, the one that names the town last. */
const FREE_LINES = ['line4', 'line3', 'line2'] as const;

/** Where a house is, as people say it: the quarter and the town. */
export function placeOf(address: Address): string | null {
  const given = (name: string) => address[name]?.trim() ?? '';
  const town = given('city') || (FREE_LINES.map(given).find((line) => line !== '') ?? '');
  const quarter = given('area');
  const named = quarter.toLowerCase() === town.toLowerCase() ? [town] : [quarter, town];
  return named.filter((name) => name !== '').join(', ') || null;
}
