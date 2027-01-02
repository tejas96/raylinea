import { spring, useShouldReduceMotion, useTempoTransition } from '@animate-ui/react/utils/motion';
import type { TranslatedText } from '@raylinea/contracts';
import { motion, type PanInfo, useDragControls } from 'motion/react';
import { type PointerEvent, type ReactNode, useRef } from 'react';
import { isPlainPress } from '../../primitives/plain-press';
import { Menu } from '../Menu/Menu';
import type { MenuItem } from '../Menu/Menu.types';

interface BoardCardProps {
  /** The card's own key, by which it slides from the column it left to the one it stands in. */
  id: string;
  name: string;
  href: string;
  face: ReactNode;
  children: ReactNode;
  acts: MenuItem[];
  actsLabel: TranslatedText;
  /** Whether it may move at all; one that may not stays where it is under a drag. */
  moves: boolean;
  onOpen: () => void;
  onDragStart: (point: { x: number; y: number }) => void;
  onDrag: (point: { x: number; y: number }) => void;
  onDragEnd: () => void;
}

/** Over the columns' heads, which stand over the cards. */
const IN_HAND = 3;

/** Where the pointer stands in the window; the library gives it in the page. */
const inWindow = ({ point }: PanInfo) => ({
  x: point.x - window.scrollX,
  y: point.y - window.scrollY,
});

export function BoardCard({
  id,
  name,
  href,
  face,
  children,
  acts,
  actsLabel,
  moves,
  onOpen,
  onDragStart,
  onDrag,
  onDragEnd,
}: BoardCardProps) {
  const calm = useShouldReduceMotion();
  const slide = useTempoTransition(spring.reflow);
  const hand = useDragControls();
  const dragged = useRef(false);

  const take = (event: PointerEvent) => {
    // The menu's list is drawn on the page's root, but React hands its presses on to the card.
    if (!event.currentTarget.contains(event.target as Node)) return;
    dragged.current = false;
    const onMenu = (event.target as Element).closest('button') !== null;
    // A finger slides the board; it moves a card by its menu.
    if (moves && event.pointerType === 'mouse' && event.button === 0 && !onMenu) hand.start(event);
  };

  return (
    <motion.li
      layout={calm ? false : 'position'}
      layoutId={calm ? undefined : id}
      transition={{ layout: slide }}
      drag={moves}
      dragListener={false}
      dragControls={hand}
      dragSnapToOrigin
      dragMomentum={false}
      whileDrag={calm ? { zIndex: IN_HAND } : { zIndex: IN_HAND, scale: 1.03, rotate: 1.5 }}
      onPointerDown={take}
      onDragStart={(_, info) => {
        dragged.current = true;
        onDragStart(inWindow(info));
      }}
      onDrag={(_, info) => onDrag(inWindow(info))}
      onDragEnd={onDragEnd}
      onClickCapture={(event) => {
        // The end of a drag is a press of the link under it, too. The keyboard's press has no count.
        if (dragged.current && event.detail > 0) event.preventDefault();
      }}
      data-moves={moves}
      className="rl-board-card group/card relative list-none rounded-lg p-3 data-[moves=true]:cursor-grab data-[moves=true]:active:cursor-grabbing"
    >
      <div className="flex min-w-0 items-start gap-1">
        <a
          href={href}
          draggable={false}
          data-board-card={id}
          className="line-clamp-4 min-w-0 flex-1 text-sm font-medium wrap-break-word text-foreground no-underline outline-none! after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-ring"
          onClick={(event) => {
            if (event.defaultPrevented || !isPlainPress(event)) return;
            event.preventDefault();
            onOpen();
          }}
        >
          {name}
        </a>
        {face}
        {acts.length === 0 ? null : (
          <span className="relative z-1 -my-2 -me-2 shrink-0">
            <Menu items={acts} label={actsLabel} />
          </span>
        )}
      </div>
      <div className="mt-1 text-sm text-muted-foreground">{children}</div>
    </motion.li>
  );
}
