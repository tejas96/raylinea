/** One field that a person typed: what was saved as they began, and what they made of it. */
export interface TypedField {
  readonly from: unknown;
  readonly to: unknown;
  /** The saved version that has it. Nobody has to save it again. */
  readonly takenAt?: number;
}

export type Typed = Readonly<Record<string, TypedField>>;

type Parts = Readonly<Record<string, unknown>>;

export const isSame = (one: unknown, other: unknown) =>
  JSON.stringify(one) === JSON.stringify(other);

const partsOf = (value: unknown): Parts =>
  typeof value === 'object' && value !== null ? (value as Parts) : {};

/** The fields of a field, such as the lines of an address: two people can write in two of them. */
function splitOf({ from, to, takenAt }: TypedField, now: unknown) {
  const [before, typed, saved] = [partsOf(from), partsOf(to), partsOf(now)];
  const names = [...new Set([...Object.keys(saved), ...Object.keys(typed)])];
  return names.map((name) => ({
    name,
    field: { from: before[name], to: typed[name], takenAt },
    now: saved[name],
  }));
}

const isTyped = ({ from, to, takenAt }: TypedField) => takenAt === undefined && !isSame(from, to);

/** What stands in the field: what was typed there, or what is saved when somebody else saved after that. */
function wordOf(field: TypedField, now: unknown): unknown {
  if (isTyped(field)) return field.to;
  return field.takenAt !== undefined && isSame(now, field.from) ? field.to : now;
}

const inEach = (
  field: TypedField,
  now: unknown,
  hasParts: boolean,
  say: (each: TypedField, saved: unknown) => unknown,
): unknown => {
  if (!hasParts) return say(field, now);
  const words = splitOf(field, now).map((part) => [part.name, say(part.field, part.now)]);
  return Object.fromEntries(words.filter(([, word]) => word !== undefined));
};

export const shownOf = (field: TypedField, now: unknown, hasParts: boolean) =>
  inEach(field, now, hasParts, wordOf);

/** What the next word typed stands on: what was saved as it began, and elsewhere what is saved now. */
export const baseOf = (field: TypedField, now: unknown, hasParts: boolean) =>
  inEach(field, now, hasParts, (each, saved) => (isTyped(each) ? each.from : saved));

const isCrossed = (field: TypedField, now: unknown) =>
  isTyped(field) && !isSame(now, field.from) && !isSame(now, field.to);

/** What two people wrote in one place. */
export interface Crossing {
  readonly theirs: unknown;
  readonly mine: unknown;
}

/** `null` where they wrote in different places, or the same. */
export function crossingOf(field: TypedField, now: unknown, hasParts: boolean): Crossing | null {
  if (!hasParts) return isCrossed(field, now) ? { theirs: now, mine: field.to } : null;
  const parts = splitOf(field, now).filter((part) => isCrossed(part.field, part.now));
  if (parts.length === 0) return null;
  return {
    theirs: Object.fromEntries(parts.map((part) => [part.name, part.now ?? ''])),
    mine: Object.fromEntries(parts.map((part) => [part.name, part.field.to ?? ''])),
  };
}

/** The same field after the person chose: theirs stays, or what was typed stands on it now. */
export function chosenOf(
  field: TypedField,
  now: unknown,
  hasParts: boolean,
  keeps: 'mine' | 'theirs',
): TypedField {
  const pick = (end: 'from' | 'to') => (each: TypedField, saved: unknown) =>
    isCrossed(each, saved) && (end === 'from' || keeps === 'theirs') ? saved : each[end];
  return {
    from: inEach(field, now, hasParts, pick('from')),
    to: inEach(field, now, hasParts, pick('to')),
  };
}

/** What a device kept is typed by anybody: only a field with both its ends is one. */
export function typedFrom(kept: unknown): Typed {
  const fields = Object.entries(partsOf(kept)).filter(([, field]) => {
    const ends = partsOf(field);
    return 'from' in ends && 'to' in ends;
  });
  return Object.fromEntries(fields) as Typed;
}
