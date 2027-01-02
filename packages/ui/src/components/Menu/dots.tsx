import type { OpenerProps } from '../../shadcn/opener';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import type { MenuProps } from './Menu.types';

/** The button of a menu that has none of its own. */
export const dots = (label: MenuProps['label'], opener: OpenerProps) => (
  <IconButton label={label} variant="ghost" opener={opener}>
    <ShellGlyph name="dots" size="sm" tone="current" />
  </IconButton>
);
