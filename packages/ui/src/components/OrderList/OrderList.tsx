'use client';
import { spring, useShouldReduceMotion, useTempoTransition } from '@animate-ui/react/utils/motion';
import { useT } from '@raylinea/i18n/react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { OrderListProps } from './OrderList.types';
import { useRowHand } from './use-row-hand';

const BY: Readonly<Record<string, -1 | 1>> = { ArrowUp: -1, ArrowDown: 1 };

export function OrderList<Item>({
  label,
  items,
  keyOf,
  nameOf,
  isFixed = false,
  children,
  onOrder,
}: OrderListProps<Item>) {
  const t = useT();
  const calm = useShouldReduceMotion();
  const slide = useTempoTransition(spring.reflow);
  const [moved, setMoved] = useState<string | null>(null);
  const hand = useRowHand(items.map(keyOf), onOrder);
  const byKey = new Map(items.map((item) => [keyOf(item), item]));
  const at = moved === null ? -1 : hand.keys.indexOf(moved);
  const last = moved === null ? undefined : byKey.get(moved);
  return (
    <>
      <ul ref={hand.list} aria-label={label} className="m-0 flex list-none flex-col p-0">
        {hand.keys.map((key) => {
          const item = byKey.get(key);
          if (item === undefined) return null;
          return (
            <motion.li
              key={key}
              layout={calm ? false : 'position'}
              transition={{ layout: slide }}
              data-in-hand={hand.inHand === key}
              className="flex min-w-0 items-center gap-2 border-0 border-b border-solid border-border last:border-b-0 data-[in-hand=true]:rounded-md data-[in-hand=true]:bg-muted"
            >
              {isFixed || items.length === 1 ? null : (
                <button
                  type="button"
                  aria-label={t('list.move', { name: nameOf(item) })}
                  className="-ms-2 grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-md border-0 bg-transparent text-muted-foreground hover:text-foreground active:cursor-grabbing"
                  {...hand.handle(key)}
                  onKeyDown={(event) => {
                    const by = BY[event.key];
                    if (by === undefined) return;
                    event.preventDefault();
                    setMoved(key);
                    hand.step(key, by);
                  }}
                >
                  <ShellGlyph name="grip" size="sm" tone="current" />
                </button>
              )}
              <div className="min-w-0 flex-1">{children(item)}</div>
            </motion.li>
          );
        })}
      </ul>
      <span aria-live="polite" className="sr-only">
        {last === undefined
          ? null
          : t('list.place', { name: nameOf(last), place: at + 1, count: hand.keys.length })}
      </span>
    </>
  );
}
