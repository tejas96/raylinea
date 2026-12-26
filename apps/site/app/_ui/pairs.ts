/**
 * A list inside one translated text: one item on each line, a name and its words with ": " between
 * them. So a translator sees the whole list at once.
 */
export function pairs(text: string, between = ': ') {
  return text
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [name = '', ...rest] = line.split(between);
      return { name, words: rest.join(between) };
    });
}
