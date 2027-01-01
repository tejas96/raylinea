import { Menu as MenuPrimitive } from '@animate-ui/react/primitives/base-ui/menu';
import type { ReactNode } from 'react';
import { ShellGlyph } from '../components/AppShell/ShellGlyph';
import { useFloatHost } from '../primitives/FloatHost';
import { cn, type Styled } from './cn';
import { FLOAT, FLOAT_EDGE, FLOAT_LIST, FLOAT_PLACE, FLOAT_ROW } from './float';

/** Base UI's menu, moved by Animate UI: it grows out of its button and one fill glides between rows. */
export const Menu = MenuPrimitive.Root;
export const MenuTrigger = MenuPrimitive.Trigger;
export const MenuRadioGroup = MenuPrimitive.RadioGroup;

type MenuContentProps = Styled<MenuPrimitive.Popup.Props> &
  Pick<MenuPrimitive.Positioner.Props, 'align' | 'side' | 'sideOffset'>;

export function MenuContent({
  className,
  align = 'start',
  side = 'bottom',
  sideOffset = 6,
  ...props
}: MenuContentProps) {
  const host = useFloatHost();
  return (
    <MenuPrimitive.Portal container={host}>
      <MenuPrimitive.Positioner
        className={FLOAT_PLACE}
        align={align}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={FLOAT_EDGE}
      >
        <MenuPrimitive.Popup
          data-slot="menu-content"
          className={cn(FLOAT, FLOAT_LIST, className)}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

type MenuItemProps = Styled<MenuPrimitive.Item.Props> & { variant?: 'default' | 'destructive' };

export function MenuItem({ className, variant = 'default', ...props }: MenuItemProps) {
  return (
    <MenuPrimitive.Item
      data-slot="menu-item"
      className={cn(
        FLOAT_ROW,
        variant === 'destructive' && 'text-destructive data-highlighted:bg-destructive-soft',
        className,
      )}
      {...props}
    />
  );
}

/** One of a set, its tick in a column every row of the set keeps. */
export function MenuRadioItem({
  className,
  children,
  ...props
}: Styled<MenuPrimitive.RadioItem.Props>) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="menu-radio-item"
      className={cn(FLOAT_ROW, className)}
      {...props}
    >
      <MenuTickColumn>
        <MenuPrimitive.RadioItemIndicator className="grid place-items-center">
          <ShellGlyph name="check" size="dense" tone="current" still />
        </MenuPrimitive.RadioItemIndicator>
      </MenuTickColumn>
      {children}
    </MenuPrimitive.RadioItem>
  );
}

/** One of a set that takes many: its box says so, and a press leaves the list open for the next. */
export function MenuCheckItem({
  className,
  checked,
  children,
  ...props
}: Styled<MenuPrimitive.CheckboxItem.Props> & { checked: boolean }) {
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="menu-check-item"
      checked={checked}
      closeOnClick={false}
      className={cn(FLOAT_ROW, className)}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          'grid size-4.5 shrink-0 place-items-center rounded-xs text-primary-foreground inset-ring transition-[background-color,box-shadow]',
          checked ? 'bg-primary inset-ring-primary' : 'bg-control inset-ring-input-hover',
        )}
      >
        <MenuPrimitive.CheckboxItemIndicator className="grid place-items-center">
          <ShellGlyph name="check" size="dense" tone="current" still />
        </MenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  );
}

/** The tick's room, empty on a row that is an act among a set. */
export function MenuTickColumn({ children }: { children?: ReactNode }) {
  return (
    <span className="grid size-4 shrink-0 place-items-center text-chosen" aria-hidden="true">
      {children}
    </span>
  );
}

/** A gap, never a line. */
export function MenuSeparator({ className, ...props }: Styled<MenuPrimitive.Separator.Props>) {
  return (
    <MenuPrimitive.Separator
      data-slot="menu-separator"
      className={cn('h-2.5', className)}
      {...props}
    />
  );
}
