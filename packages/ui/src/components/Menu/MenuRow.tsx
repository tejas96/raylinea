import { cn } from '../../shadcn/cn';
import {
  MenuItem as BaseItem,
  MenuRadioItem,
  MenuSeparator,
  MenuTickColumn,
} from '../../shadcn/menu';
import { ActionReason } from '../ActionReason/ActionReason';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { renderMarks } from '../ChipGroup/ChipGroup';
import { actOnChoice, menuItemName } from './Menu.logic';
import type { MenuItem, MenuProps } from './Menu.types';

interface MenuRowProps {
  item: MenuItem;
  /** The list is one set's options: each row keeps the tick's room. */
  single: boolean;
  onSelect: MenuProps['onSelect'];
  /** Gives the focus back to the menu's button. */
  toOpener: () => void;
}

/** One row: a gap, an option of the set, or an act. */
export function MenuRow({ item, single, onSelect, toOpener }: MenuRowProps) {
  if (item.separator === true) return <MenuSeparator />;
  const disabled = item.disabled === true;
  const reason = disabled ? item.disabledReason : undefined;
  const row = {
    disabled,
    className: cn(reason !== undefined && 'items-start py-2'),
    onClick: () => {
      // First, so a dialog the act opens gives the focus back to the button, not to a row that is gone.
      toOpener();
      actOnChoice(item, onSelect);
    },
  };
  const face = (
    <>
      {item.icon ??
        (item.destructive === true ? <ShellGlyph name="trash" size="sm" tone="current" /> : null)}
      <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        <span className="flex max-w-full flex-wrap items-center gap-2">
          <span className={cn('min-w-0 wrap-break-word', item.selected === true && 'font-medium')}>
            {item.label}
          </span>
          {renderMarks(item.marks)}
        </span>
        {/* Why it is off is the second line; `meta` keeps its own job. */}
        {reason === undefined ? null : <ActionReason reason={reason} />}
      </span>
      {item.meta === undefined ? null : (
        <span className="shrink-0 text-xs text-placeholder">{item.meta}</span>
      )}
    </>
  );
  const name = menuItemName(item);
  if (single && item.selected !== undefined && name !== undefined) {
    return (
      <MenuRadioItem value={name} closeOnClick {...row}>
        {face}
      </MenuRadioItem>
    );
  }
  return (
    <BaseItem variant={item.destructive === true ? 'destructive' : 'default'} {...row}>
      {single ? <MenuTickColumn /> : null}
      {face}
    </BaseItem>
  );
}
