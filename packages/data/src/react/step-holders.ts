import type { EnergyWindow } from './energy-view';
import type { PanelsScreen } from './panels-screen-view';
import type { WiringFootShown } from './wiring-screen-view';

/**
 * What holds a number in the Panels step: a distance of the row in hand or its tilt and gaps, the
 * walkway's width, the one of the safety things that is picked, or the limit of the sun.
 */
export function panelsHolderOf({
  row,
  safety,
  item,
  sun,
}: Pick<PanelsScreen, 'row' | 'safety' | 'item' | 'sun'>): string | null {
  if (row !== null && row.typing !== null) return `row:${row.id}:${row.typing.side}`;
  if (row !== null && row.numbers !== null) return `numbers:${row.id}`;
  if (safety !== null) return 'safety:way';
  if (item !== null) return `safety:${item.item.id}`;
  return sun === null ? null : 'sun';
}

/** What holds a number in the Wiring step: its number card, or the slider of how many inverters. */
export function wiringHolderOf(foot: WiringFootShown | null): string | null {
  if (foot?.kind === 'boxes') return foot.boxes.slider === null ? null : 'wiring:boxes';
  return foot?.kind === 'number' ? `wiring:${JSON.stringify(foot.number.number)}` : null;
}

/** What holds a number in the Result step: the loss a person has open. */
export function energyHolderOf(energy: EnergyWindow | null): string | null {
  return energy === null || energy.open === null ? null : `energy:${energy.open.name}`;
}
