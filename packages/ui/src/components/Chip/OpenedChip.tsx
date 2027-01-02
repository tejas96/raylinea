import { useT } from '@raylinea/i18n/react';
import type { Started } from '../../primitives/late';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../shadcn/menu';
import type { OpenerProps } from '../../shadcn/opener';
import { MenuFinder } from '../FilterBar/MenuFinder';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import type { ChipMenuProps } from './Chip.types';
import { ChipFace } from './ChipFace';

/** The chip with its list, as soon as the list's code is there. */
export function OpenedChip({
  label,
  finds,
  options,
  none,
  onPick,
  startsOpen = false,
  ...chip
}: Started<ChipMenuProps>) {
  const t = useT();
  return (
    <Menu modal={false} defaultOpen={startsOpen}>
      <MenuTrigger render={(opener: OpenerProps) => <ChipFace {...chip} opener={opener} />} />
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
