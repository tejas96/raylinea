/**
 * Two values hold the same content however they were built — object keys in any order, `undefined`
 * keys dropped. A settings draft compares itself with what is saved through this, so moving a field and
 * moving it back reads as unchanged; the design studio compares two steels the same way, one of them
 * read back from storage with its keys in another order.
 */
export function sameContent(a: unknown, b: unknown): boolean {
  return canonicalJson(a) === canonicalJson(b);
}

function byKey([a]: [string, unknown], [b]: [string, unknown]): number {
  return a < b ? -1 : 1;
}

function sortedKeys(_key: string, held: unknown): unknown {
  return held !== null && typeof held === 'object' && !Array.isArray(held)
    ? Object.fromEntries(Object.entries(held).sort(byKey))
    : held;
}

/**
 * JSON with every object's keys sorted. `jsonb` stores a value in its own key order, so the
 * literal that was written and the row that comes back compare equal only this way; a plain
 * `JSON.stringify` would call every unchanged one a new revision.
 */
export function canonicalJson(value: unknown): string {
  return value === undefined ? 'undefined' : JSON.stringify(value, sortedKeys);
}
