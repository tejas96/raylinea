/** A name cut where the typed words stand in it, so a row shows why it was found. */
export function matchOf(name: string, query: string): readonly [string, string, string] {
  const words = query.trim().replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  // By a pattern, not in small letters: a letter that is two in small ones moves every place after it.
  const found = words === '' ? null : new RegExp(words, 'iu').exec(name);
  if (found === null) return [name, '', ''];
  const [match] = found;
  const after = found.index + match.length;
  return [name.slice(0, found.index), match, name.slice(after)];
}
