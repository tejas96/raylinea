import { BOM_PLAIN_PARTS, BOM_SIZED_PARTS, type BomLine, type BomName, type BomSpec } from './bom';
import type { StoredBomName } from './hand-bom';
import { STEEL_PART_NAMES } from './steel-parts';
import { WALK_PART_NAMES } from './steel-walks-count';
import { walkPartWord } from './steel-walks-words';

/**
 * The name of a line as a design holds it, with the size of a part that has it in its facts: once the design
 * drops the line, nothing else says which of two angles, or of two isolators, it was.
 */

type Named = Pick<BomLine, 'name' | 'spec'>;

function sizeIn(spec: BomSpec | null): string | null {
  if (spec?.kind === 'size') return spec.size;
  return spec?.kind === 'switch' && spec.amps !== null ? `${spec.amps} A` : null;
}

export function storedNameOf({ name, spec }: Named): StoredBomName {
  const size = sizeIn(spec);
  return size === null || name.of === 'model' || 'size' in name ? name : { ...name, size };
}

/** Whether two stored names are one part, in one size and with as many cores: a bar's metal is not in its name. */
export function sameStoredName(one: StoredBomName, other: StoredBomName): boolean {
  if ('name' in one || 'name' in other) {
    return 'name' in one && 'name' in other && one.name === other.name;
  }
  return (
    one.of === other.of &&
    one.part === other.part &&
    one.size === other.size &&
    one.cores === other.cores
  );
}

/** What is said of these is in no name: two boxes with other breakers are both an ACDB. */
const UNTOLD: ReadonlySet<BomSpec['kind']> = new Set([
  ...(['dcdb', 'combiner', 'acdb', 'surge', 'maker', 'weight'] as const),
]);

/** Whether a line's name tells it from every other line of its part. */
export const toldByName = ({ spec }: Named): boolean => spec === null || !UNTOLD.has(spec.kind);

const WALK_WORDS = WALK_PART_NAMES.map(walkPartWord);

const isOneOf = <Name extends string>(names: readonly Name[], name: string): name is Name =>
  (names as readonly string[]).includes(name);

/** A name as stored, in one of this release's; a part it does not know is called by its own key. */
function nameOf(stored: StoredBomName): BomName {
  if ('name' in stored) return stored;
  const { of, part, size, cores } = stored;
  if (of === 'steel' && isOneOf(STEEL_PART_NAMES, part)) return { of: 'steel', part };
  if (of === 'walkway' && isOneOf(WALK_WORDS, part)) return { of: 'walkway', part };
  if (of === 'part' && isOneOf(BOM_PLAIN_PARTS, part)) return { of: 'part', part };
  if (of === 'part' && size !== undefined) {
    if (isOneOf(BOM_SIZED_PARTS, part)) return { of: 'part', part, size };
    if (part === 'ac_cable' && cores !== undefined)
      return { of: 'part', part: 'ac_cable', size, cores };
  }
  return { of: 'model', name: [part.replaceAll('_', ' '), size ?? ''].join(' ').trim() };
}

/** What a stored name says of a line the design does not have: what it is called, and its size. */
export function namedAsStored(stored: StoredBomName): Named {
  const name = nameOf(stored);
  const size = 'size' in stored && name.of !== 'model' && !('size' in name) ? stored.size : null;
  const spec: BomSpec | null = typeof size === 'string' ? { kind: 'size', size } : null;
  return { name, spec };
}
