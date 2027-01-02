import { useRef, useState } from 'react';
import type { Started } from '../../primitives/late';
import { Menu as BaseMenu, MenuContent, MenuRadioGroup, MenuTrigger } from '../../shadcn/menu';
import { dots } from './dots';
import { menuInSafeOrder, menuItemName, menuRowKey } from './Menu.logic';
import type { MenuProps } from './Menu.types';
import { MenuRow } from './MenuRow';

/** The menu with all it does, as soon as its code is there. */
export function OpenedMenu({
  items: given,
  trigger = (opener) => dots(label, opener),
  label,
  align = 'end',
  width = 220,
  selection = 'none',
  onSelect,
  startsOpen = false,
}: Started<MenuProps>) {
  const [open, setOpen] = useState(startsOpen);
  const button = useRef<HTMLButtonElement>(null);
  const items = menuInSafeOrder(given);
  const single = selection === 'single';
  const chosen = items.find((item) => item.selected === true);
  const rows = items.map((item, index) => (
    <MenuRow
      key={menuRowKey(item, index)}
      item={item}
      single={single}
      onSelect={onSelect}
      toOpener={() => button.current?.focus()}
    />
  ));
  return (
    <BaseMenu open={open} onOpenChange={setOpen} modal={false}>
      <MenuTrigger ref={button} render={trigger} />
      <MenuContent
        align={align}
        // The list's own name: its button may show only the option in hand.
        aria-labelledby={undefined}
        aria-label={label}
        style={{ width }}
      >
        {single ? (
          <MenuRadioGroup value={chosen === undefined ? null : menuItemName(chosen)}>
            {rows}
          </MenuRadioGroup>
        ) : (
          rows
        )}
      </MenuContent>
    </BaseMenu>
  );
}
