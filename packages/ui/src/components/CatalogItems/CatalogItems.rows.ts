import type { ComponentKind } from '@raylinea/domain';
import type { DataTableLeading } from '../DataTable/DataTableColumn.types';

/** A kind's tile: the glyph on its iris, as `Avatar` and `Badge` tint a kind. */
export const CATALOG_KIND_LEADING: Readonly<Record<ComponentKind, DataTableLeading>> = {
  panel: { glyph: 'solar-panel', hue: 'ocean' },
  inverter: { glyph: 'inverter', hue: 'teal' },
  micro_inverter: { glyph: 'inverter', hue: 'teal' },
  optimiser: { glyph: 'inverter', hue: 'teal' },
  battery: { glyph: 'battery', hue: 'plum' },
};
