/** The same letters with and without their marks: "uber" finds "Übersicht". */
const bare = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/**
 * Whether a line is meant by what somebody types: by its name, or by the other words for it. Each typed
 * word begins one of them, so "bank acc" finds the account.
 */
export function fitsTyped(typed: string, name: string, others = ''): boolean {
  const asked = bare(typed);
  if (bare(name).includes(asked)) return true;
  const words = bare(`${name} ${others}`).split(/[\s,]+/u);
  return asked.split(/\s+/u).every((part) => words.some((word) => word.startsWith(part)));
}
