import { theme } from '@raylinea/theme';
import { type RefObject, useEffect, useState } from 'react';
import { Tooltip, TooltipContent } from '../../shadcn/tooltip';

interface Cut {
  cell: Element;
  words: string;
}

/**
 * The whole of a cell that is cut, in one tip for the table: it follows the pointer from cell to cell,
 * where a tip to each cell would be hundreds. A screen reader hears the whole cell already.
 */
export function CutTip({ within }: { within: RefObject<HTMLElement | null> }) {
  const [cut, setCut] = useState<Cut | null>(null);
  useEffect(() => {
    const box = within.current;
    if (box === null) return;
    let wait = 0;
    let over: Element | null = null;
    const leave = () => {
      window.clearTimeout(wait);
      over = null;
      setCut(null);
    };
    const enter = ({ target, pointerType }: PointerEvent) => {
      const cell = target instanceof Element ? target.closest('[data-cut]') : null;
      if (cell === over) return;
      leave();
      // A finger has no hover: it opens the row, which says it all.
      if (cell === null || pointerType === 'touch' || cell.scrollWidth <= cell.clientWidth) return;
      over = cell;
      const words = cell.textContent ?? '';
      wait = window.setTimeout(() => setCut({ cell, words }), theme.motion.tipDelayMs);
    };
    box.addEventListener('pointerover', enter);
    box.addEventListener('pointerleave', leave);
    box.addEventListener('scroll', leave, { passive: true });
    return () => {
      window.clearTimeout(wait);
      box.removeEventListener('pointerover', enter);
      box.removeEventListener('pointerleave', leave);
      box.removeEventListener('scroll', leave);
    };
  }, [within]);
  return (
    <Tooltip open={cut !== null}>
      <TooltipContent anchor={cut?.cell} aria-hidden="true">
        {cut?.words}
      </TooltipContent>
    </Tooltip>
  );
}
