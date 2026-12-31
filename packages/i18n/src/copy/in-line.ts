/**
 * A name inside a sentence: its first letter small where it reads as common words ("Water tank" in
 * "Place the water tank"), kept where it is a short form ("AC unit"); a script with no capitals is as
 * it is.
 */
export function nameInLine(name: string): string {
  const [first = '', second = ''] = name;
  return second !== second.toLocaleUpperCase() ? first.toLocaleLowerCase() + name.slice(1) : name;
}

/** Words that open a line: their first letter a capital, in a script that has them. */
export const capitalised = (words: string): string =>
  words.charAt(0).toLocaleUpperCase() + words.slice(1);
