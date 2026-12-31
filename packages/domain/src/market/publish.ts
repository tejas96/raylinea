import { canonicalJson } from '../format/same-content';
import { envelopeOf, type PackEnvelope } from './envelope';
import type { MarketPack } from './pack';
import { parseStoredPack } from './parser';
import type { PackPayload } from './payload';
import { isRecord } from './stored-values';
import { packVersion } from './version';

/**
 * What publishing `candidate` over its market's current envelope writes: revision 1 when the
 * market has none, the next revision when the payload differs, and nothing when it does not.
 * The revision is assigned here, never read off the literal: a literal's own version
 * says where it was authored, the store says what was published.
 */
export function nextEnvelope(
  candidate: MarketPack,
  current: PackEnvelope | null,
  publishedAt: string,
): PackEnvelope | null {
  if (current !== null && current.market !== candidate.market) {
    throw new RangeError(`${candidate.market} cannot revise the ${current.market} pack`);
  }
  const revision = current === null ? 1 : current.revision + 1;
  const next = envelopeOf(revised(candidate, revision), publishedAt);
  if (current === null) return next;
  const pack = withUndeclared(next.pack, current);
  return canonicalJson(current.pack) === canonicalJson(pack) ? null : { ...next, pack };
}

function revised(pack: MarketPack, revision: number): MarketPack {
  return { ...pack, version: packVersion(pack.market, revision) };
}

/**
 * `next` with each property of the current row that this code does not declare. The 3D studio, an
 * app of its own, publishes its facts into the same row, and would read its defaults in silence if a
 * publish from here dropped them. A list is replaced whole, and so is a row that does not parse.
 */
function withUndeclared(next: PackPayload, current: PackEnvelope): PackPayload {
  const read = parseStoredPack(current);
  return read.ok ? keeping(next, current.pack, { ...read.pack }) : next;
}

type Stored = Readonly<Record<string, unknown>>;

function keeping<T extends Stored>(next: T, stored: Stored, declared: Stored): T {
  const kept = Object.entries(stored).flatMap(([name, value]): [string, unknown][] => {
    const own = next[name];
    const known = declared[name];
    if (isRecord(own) && isRecord(value) && isRecord(known)) {
      return [[name, keeping(own, value, known)]];
    }
    return Object.hasOwn(declared, name) || Object.hasOwn(next, name) ? [] : [[name, value]];
  });
  return { ...next, ...Object.fromEntries(kept) };
}
