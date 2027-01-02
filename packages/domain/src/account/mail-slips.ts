/** Mail services that many people use all over the world or in a whole country. */
const KNOWN = [
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'yahoo.de',
  'ymail.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'rediffmail.com',
  'mail.com',
  'aol.com',
  'web.de',
  'gmx.de',
  'gmx.net',
  'gmx.com',
  't-online.de',
  'freenet.de',
  'comcast.net',
  'proton.me',
  'protonmail.com',
  'zoho.com',
] as const;

const END_SLIPS = /\.(?:con|cmo|comm|cim|vom|xom|cm)$/;
/** A shorter name is one letter away from too many real ones. */
const LONG_ENOUGH = 8;

/** Whether one letter more, less, other, or two letters changed over make one word of the other. */
function isOneSlipApart(one: string, other: string): boolean {
  if (Math.abs(one.length - other.length) > 1 || one === other) return false;
  let at = 0;
  while (at < one.length && one[at] === other[at]) at += 1;
  const restOf = (word: string, from: number) => word.slice(from);
  const isTurned =
    one[at] === other[at + 1] &&
    one[at + 1] === other[at] &&
    restOf(one, at + 2) === restOf(other, at + 2);
  return (
    isTurned ||
    restOf(one, at + 1) === restOf(other, at + 1) ||
    restOf(one, at + 1) === restOf(other, at) ||
    restOf(one, at) === restOf(other, at + 1)
  );
}

/** The address that was most likely meant, where the typed one looks like a slip of the finger; else `null`. */
export function mailMeant(typed: string): string | null {
  const [name, host, ...more] = typed.trim().toLowerCase().split('@');
  if (!name || !host || more.length > 0) return null;
  const ended = host.replace(END_SLIPS, '.com');
  if (KNOWN.some((known) => known === host)) return null;
  const meant =
    KNOWN.find((known) => known === ended) ??
    KNOWN.find((known) => known.length >= LONG_ENOUGH && isOneSlipApart(ended, known)) ??
    (ended === host ? undefined : ended);
  return meant === undefined ? null : `${typed.trim().slice(0, name.length)}@${meant}`;
}
