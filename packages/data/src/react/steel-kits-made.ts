import { barCodeOf } from '@raylinea/domain/studio-kernel';
import type { SteelKitCounted } from './steel-card-view';
import type { SteelGot } from './use-steel-reads';

/** A maker's systems counted from the steel as made: the whole design's, and one line's own share. */

const CABLE = barCodeOf('cable');

type Kits = NonNullable<Exclude<SteelGot, 'failed'>['list']>['kits'];

/** A maker's systems as made: each roof and frame's kit, and each table's frame and cable lines. */
export interface SteelKitsMade {
  readonly kits: Kits;
  /** By the table's place in the answer, as `SteelFigures.tables`. */
  readonly tables: readonly { readonly frame: string; readonly cables: number }[];
}

/** A maker's parts over these kits, each by its name, and the anchors; a count not known stays so. */
function partsOf(kits: Kits) {
  const parts = new Map<string, number | null>();
  let anchors: number | null = null;
  for (const kit of kits) {
    if (kit.anchors !== null) anchors = (anchors ?? 0) + kit.anchors;
    for (const one of kit.counts) {
      const was = parts.get(one.name);
      parts.set(one.name, one.n === null || was === null ? null : (was ?? 0) + one.n);
    }
  }
  return { anchors, parts: [...parts].map(([name, n]) => ({ name, n })) };
}

/** A maker's kits as made, and each table's cable lines. */
export function kitsMadeOf(got: Exclude<SteelGot, 'failed'>): SteelKitsMade | null {
  const kits = got.list?.kits ?? [];
  if (kits.length === 0) return null;
  const { bars, rows } = got.made;
  const cables = rows.map(() => 0);
  for (let i = 0; i < bars.count; i++) {
    const table = bars.row[i] as number;
    if (bars.kind[i] === CABLE) cables[table] = (cables[table] ?? 0) + 1;
  }
  return {
    kits,
    tables: rows.map((table, at) => ({ frame: table.frame, cables: cables[at] ?? 0 })),
  };
}

/**
 * One line's maker system counted: the kits of its roofs and of the frames its tables stand on, and the
 * cable lines drawn on its tables — never another line's, though the steel is made for every pick.
 * `null` where its tables hold no maker's parts.
 */
export function kitCountedOf(
  figures: {
    readonly kit: SteelKitsMade | null;
    /** Each table's panel rows, by its place in the answer (`SteelFigures.tables`). */
    readonly tables: readonly (readonly string[])[];
  },
  /** The line's roofs, by their place in the design's roofs (a kit's `roof`). */
  roofs: ReadonlySet<number>,
  rows: ReadonlySet<string>,
): SteelKitCounted | null {
  const made = figures.kit;
  if (made === null) return null;
  const frames = new Set<string>();
  let lines = 0;
  made.tables.forEach((table, at) => {
    if (!(figures.tables[at] ?? []).some((row) => rows.has(row))) return;
    frames.add(table.frame);
    lines += table.cables;
  });
  const kits = made.kits.filter((kit) => roofs.has(kit.roof) && frames.has(kit.frame));
  return kits.length === 0 ? null : { lines, ...partsOf(kits) };
}
