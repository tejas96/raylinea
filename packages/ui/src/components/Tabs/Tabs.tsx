import type { BaseUIEvent } from '@base-ui/react/types';
import { type MouseEvent, type ReactNode, useEffect, useRef } from 'react';
import { isPlainPress } from '../../primitives/plain-press';
import { useHiddenSides } from '../../primitives/use-hidden-sides';
import { useReducedMotion } from '../../primitives/use-reduced-motion';
import { Tabs as BaseTabs, TabsList, TabsPanel, TabsTab } from '../../shadcn/tabs';
import { useFormat } from '../LanguageProvider/use-format';
import { keyOf, slideTo } from './Tabs.logic';
import type { TabItem, TabsProps } from './Tabs.types';

/** What shows of the next tab, in px, so a row that slides says so. */
const BESIDE = 24;

/**
 * Words on one line, the chosen one underlined. The arrows walk them, and Enter or Space opens one.
 * Where they do not fit, the row slides and fades at the side where more wait.
 */
export function Tabs<Key extends string>({
  label,
  items,
  value,
  onChange,
  children,
}: TabsProps<Key>) {
  const row = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  useHiddenSides(row);
  // The chosen tab may come from an address, or stand half out of the row as it is pressed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it slides once for each tab chosen
  useEffect(() => {
    const box = row.current;
    const tab = box?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!box || !tab) return;
    // By where it is drawn: its own list, not this row, is what its `offsetLeft` counts from.
    const start = tab.getBoundingClientRect().left - box.getBoundingClientRect().left;
    const place = { start: start + box.scrollLeft, width: tab.offsetWidth };
    const left = slideTo(place, box, BESIDE);
    if (left !== null) box.scrollTo({ left, behavior: calm ? 'instant' : 'smooth' });
  }, [value]);
  return (
    <BaseTabs
      value={value}
      onValueChange={(next) => {
        const key = keyOf(items, next);
        if (key !== null) onChange(key);
      }}
    >
      <div className="border-0 border-b border-solid border-border">
        {/* The first word, not its press, stands on the page's edge. */}
        <div
          ref={row}
          className="relative -mx-3 -mb-px overflow-x-auto overflow-y-hidden overscroll-x-contain fade-hidden [scrollbar-width:none]"
        >
          <TabsList aria-label={label}>
            {items.map((item) => (
              <OneTab key={item.key} item={item} />
            ))}
          </TabsList>
        </div>
      </div>
      {items.map(({ key }) => (
        <TabsPanel key={key} value={key} className="rounded-sm pt-6">
          <PanelBody of={key} draw={children} />
        </TabsPanel>
      ))}
    </BaseTabs>
  );
}

/** Drawn only in a panel that is up: the one that leaves keeps its words until it has faded. */
function PanelBody<Key extends string>({ of, draw }: { of: Key; draw: (key: Key) => ReactNode }) {
  return draw(of);
}

function OneTab({ item: { key, label, count, href } }: { item: TabItem }) {
  const format = useFormat();
  const link =
    href === undefined
      ? undefined
      : {
          nativeButton: false,
          // biome-ignore lint/a11y/useAnchorContent: the tab gives it its words
          render: <a href={href} />,
          onClick: (event: BaseUIEvent<MouseEvent<HTMLElement>>) => {
            if (isPlainPress(event)) event.preventDefault();
            // A new tab, a copy: the browser's, and this page stays as it is.
            else event.preventBaseUIHandler();
          },
        };
  return (
    <TabsTab value={key} {...link}>
      {label}
      {count === undefined ? null : (
        <span className="text-xs font-normal text-placeholder tabular-nums">
          {format.number(count)}
        </span>
      )}
    </TabsTab>
  );
}
