import type { SteelBarKind, SteelBuildDoes, SteelBuildStep } from '@raylinea/domain';
import {
  barKindOf,
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  spotKindOf,
} from '@raylinea/domain/studio-kernel';

/**
 * What a person does in a step of how it is built, by what each table has: rails stand on feet or across
 * lower rails, clamps on purlins, rails, rafters, brackets or seam clamps. A design with two kinds of frame says both.
 */

/** The kinds of bar and small part one table is made of. */
interface TableHas {
  readonly bar: (...kinds: readonly SteelBarKind[]) => boolean;
  readonly spot: (...kinds: readonly SteelSpotKind[]) => boolean;
}

function tableHas(made: SteelMade, row: SteelRowMade): TableHas {
  const bars = new Set<SteelBarKind | null>();
  const spots = new Set<SteelSpotKind | null>();
  for (let i = row.bars[0]; i < row.bars[1]; i++) bars.add(barKindOf(made.bars.kind[i] as number));
  for (let i = row.spots[0]; i < row.spots[1]; i++)
    spots.add(spotKindOf(made.spots.kind[i] as number));
  return {
    bar: (...kinds) => kinds.some((kind) => bars.has(kind)),
    spot: (...kinds) => kinds.some((kind) => spots.has(kind)),
  };
}

/** What a table's clamps stand on. */
function clampsOn({ bar, spot }: TableHas): SteelBuildDoes | null {
  if (!spot('mid', 'end', 'panel_bolt')) return null;
  if (bar('roof_rail', 'short_rail')) return 'clamps_on_rails';
  if (bar('purlin', 'long', 'rail')) return 'clamps';
  if (bar('rafter')) return 'clamps_on_rafters';
  return spot('seam_clamp') ? 'clamps_on_seams' : 'clamps_on_brackets';
}

/** The steps whose work differs by the table; each `null` where the table has none of it. */
const DOES: Partial<Record<SteelBuildStep, (has: TableHas) => SteelBuildDoes | null>> = {
  // Blocks cast in place say how long they cure instead.
  blocks: ({ spot }) => (spot('mat') && !spot('block') ? 'weights' : null),
  feet: ({ bar, spot }) => {
    if (bar('short_rail')) return 'short_rails';
    const feet = [
      'roof_foot',
      'hook',
      'bracket',
      'seam_clamp',
      'hanger',
      'flashing',
      'line_anchor',
    ] as const;
    return spot(...feet) ? 'feet' : null;
  },
  rafters: ({ bar, spot }) => {
    if (bar('beam')) return 'beams';
    if (!bar('rafter')) return null;
    return spot('leg_cleat') ? 'rafters' : 'rafters_plain';
  },
  purlins: ({ bar }) => {
    if (!bar('purlin', 'long', 'rail')) return null;
    if (bar('beam')) return 'purlins_on_beams';
    // A row on its neighbour's beams or rafters has none of its own: the neighbour says what they lie on.
    return bar('rafter') ? 'purlins' : null;
  },
  rails: ({ bar }) => {
    if (!bar('roof_rail')) return null;
    return bar('under_rail') ? 'rails_across' : 'rails';
  },
  clamps: clampsOn,
};

/** What a person does in a step of this steel, each thing once. */
export function buildDoesOf(made: SteelMade, step: SteelBuildStep): readonly SteelBuildDoes[] {
  const own = DOES[step];
  if (own === undefined) return step === 'blocks' ? [] : [step];
  return [...new Set(made.rows.flatMap((row) => own(tableHas(made, row)) ?? []))];
}
