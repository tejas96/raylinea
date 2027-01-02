import { type Before, late } from '../../primitives/late';
import type { OpenerProps } from '../../shadcn/opener';
import { dots } from './dots';
import type { MenuProps } from './Menu.types';

const MenuBefore: Before<MenuProps> = ({ trigger, label, hold, start }) => {
  const opener: OpenerProps = {
    ref: hold,
    'aria-haspopup': 'menu',
    'aria-expanded': false,
    onClick: start,
  };
  return trigger === undefined ? dots(label, opener) : trigger(opener);
};

/**
 * A button that opens a list of acts, or of one set's options (`selection="single"`): shadcn's menu,
 * moved by Animate UI, under this package's contract. The arrows, Home, End and a typed letter walk
 * the list, Escape closes it, and the focus goes back to the button.
 */
export const Menu = late<MenuProps>(
  () => import('./OpenedMenu').then((file) => file.OpenedMenu),
  MenuBefore,
);
