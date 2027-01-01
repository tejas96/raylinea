import type { Translate } from '@raylinea/i18n';
import type { MenuItem } from '../Menu/Menu.types';
import type { BoardColumn } from './Board.types';

/** The menu's moves: every other column the card may go to, in the board's order. */
export function moveItems<Stage extends string>(
  columns: readonly BoardColumn<unknown, Stage>[],
  to: readonly Stage[],
  t: Translate,
  onMove: (column: Stage) => void,
): MenuItem[] {
  return columns
    .filter(({ key }) => to.includes(key))
    .map(({ key, label }) => ({
      key,
      label: t('board.moveTo', { stage: label }),
      onSelect: () => onMove(key),
    }));
}

/** What a card in hand makes of a column. Its own stays as it is: letting go there moves nothing. */
export function dropStateOf(
  drag: { to: readonly string[]; over: string | null } | null,
  column: string,
  home: boolean,
): 'open' | 'over' | 'closed' | undefined {
  if (drag === null || home) return undefined;
  if (drag.over === column) return 'over';
  return drag.to.includes(column) ? 'open' : 'closed';
}
