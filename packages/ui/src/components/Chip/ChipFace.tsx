import type { OpenerProps } from '../../shadcn/opener';
import { Toggle } from '../../shadcn/toggle';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { ChipMenuProps } from './Chip.types';

/** The chip's button: the same before and after its list is there. */
export function ChipFace({
  children,
  glyph,
  opener,
}: Pick<ChipMenuProps, 'children' | 'glyph'> & { opener: OpenerProps }) {
  return (
    <Toggle {...opener}>
      <ShellGlyph name={glyph} size="dense" tone="current" />
      {children}
      <ShellGlyph name="chevron" size="dense" tone="current" still />
    </Toggle>
  );
}
