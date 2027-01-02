import { type Before, late } from '../../primitives/late';
import type { ChipMenuProps } from './Chip.types';
import { ChipFace } from './ChipFace';

const ChipBefore: Before<ChipMenuProps> = ({ children, glyph, hold, start }) => (
  <ChipFace
    glyph={glyph}
    opener={{ ref: hold, 'aria-haspopup': 'menu', 'aria-expanded': false, onClick: start }}
  >
    {children}
  </ChipFace>
);

/** A chip whose press opens the list it is chosen from, with the letters to find one in it. */
export const ChipMenu = late<ChipMenuProps>(
  () => import('./OpenedChip').then((file) => file.OpenedChip),
  ChipBefore,
);
