/** What a person typed, as an `ilike` pattern that finds it anywhere: its `%`, `_` and `\` are taken as written. */
export function holdingPattern(typed: string): string {
  return `%${typed.replace(/[\\%_]/g, (sign) => `\\${sign}`)}%`;
}
