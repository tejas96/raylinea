import { useRef, useState } from 'react';
import { Menu as BaseMenu, MenuContent, MenuRadioGroup, MenuTrigger } from '../../shadcn/menu';
import type { OpenerProps } from '../../shadcn/opener';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import { useOverlayLayer } from '../Sheet/use-overlay-dismiss';
import { menuInSafeOrder, menuItemName, menuRowKey } from './Menu.logic';
import type { MenuProps } from './Menu.types';
import { MenuRow } from './MenuRow';

/**
 * A button that opens a list of acts, or of one set's options (`selection="single"`): shadcn's menu,
 * moved by Animate UI, under this package's contract. The arrows, Home, End and a typed letter walk
 * the list, Escape closes it, and the focus goes back to the button.
 */
export function Menu({
  items: given,
  trigger = (opener) => dots(label, opener),
  label,
  align = 'end',
  width = 220,
  selection = 'none',
  onSelect,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useOverlayLayer(open);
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

const dots = (label: MenuProps['label'], opener: OpenerProps) => (
  <IconButton label={label} variant="ghost" opener={opener}>
    <ShellGlyph name="dots" size="sm" tone="current" />
  </IconButton>
);
