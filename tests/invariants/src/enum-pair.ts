/** The quoted literals of a CHECK as Postgres prints it back (`'text/csv'::text`). */
export function checkedValues(definition: string): string[] {
  return [...definition.matchAll(/'((?:[^']|'')*)'/g)].map(([, value = '']) =>
    value.replace(/''/g, "'"),
  );
}

/**
 * Deliberately one-directional. A contract enum with no pg counterpart is NOT a failure:
 * under Law 9 its table lands with its owning module (provenanceTier and workflowStatus are
 * wire-only today). The migration that stores a new enum pairs it with its contract.
 */

export function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`enum-parity: ${msg}`);
}

/**
 * One mapped pair's value-for-value comparison, split out so the caller stays a flat loop.
 * Order-insensitive: pgEnum sort order and z.enum declaration order are both arbitrary, so
 * only the SET matters.
 */
export function checkMappedPair(
  typname: string,
  options: readonly string[],
  contract: string,
  dbEnums: Map<string, string[]>,
  problems: string[],
): void {
  const dbValues = dbEnums.get(typname);
  if (!dbValues) {
    problems.push(`"${typname}" is missing from the database, but ${contract} expects it`);
    return;
  }
  const inDb = [...dbValues].sort();
  const inContract = [...options].sort();
  const onlyDb = inDb.filter((v) => !inContract.includes(v));
  const onlyContract = inContract.filter((v) => !inDb.includes(v));
  if (onlyDb.length || onlyContract.length) {
    problems.push(
      `${typname} ↔ ${contract} DRIFT` +
        (onlyDb.length ? `\n      only in database: ${onlyDb.join(', ')}` : '') +
        (onlyContract.length ? `\n      only in contract: ${onlyContract.join(', ')}` : ''),
    );
  }
}
