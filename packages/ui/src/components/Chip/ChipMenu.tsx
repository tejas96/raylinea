import { useT } from '@raylinea/i18n/react';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../shadcn/menu';
import type { OpenerProps } from '../../shadcn/opener';
import { Toggle } from '../../shadcn/toggle';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { MenuFinder } from '../FilterBar/MenuFinder';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import type { ChipMenuProps } from './Chip.types';

/** A chip whose press opens the list it is chosen from, with the letters to find one in it. */
export function ChipMenu({ children, glyph, label, finds, options, none, onPick }: ChipMenuProps) {
  const t = useT();
  return (
    <Menu modal={false}>
      <MenuTrigger
        render={(opener: OpenerProps) => (
          <Toggle {...opener}>
            <ShellGlyph name={glyph} size="dense" tone="current" />
            {children}
            <ShellGlyph name="chevron" size="dense" tone="current" still />
          </Toggle>
        )}
      />
      <MenuContent aria-labelledby={undefined} aria-label={label} className="min-w-64">
        <MenuFinder {...finds} />
        <ReadFrame
          read={options}
          isNone={(found) => found.length === 0}
          failed={t('combobox.failed')}
          empty={<p className="m-0 px-3 py-2 text-sm text-muted-foreground">{none}</p>}
        >
          {(found) =>
            (found ?? []).map((option) => (
              <MenuItem key={option.value} onClick={() => onPick(option)}>
                <span className="min-w-0 flex-1 wrap-break-word">{option.label}</span>
              </MenuItem>
            ))
          }
        </ReadFrame>
      </MenuContent>
    </Menu>
  );
}
