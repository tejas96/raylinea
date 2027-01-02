import { useOpener } from '../../primitives/use-opener';
import { useOverlay } from '../../primitives/use-overlay';
import { Drawer, DrawerContent, DrawerTitle } from '../../shadcn/drawer';
import { DialogHead } from '../Dialog/DialogHead';
import type { SidePanelProps } from './SidePanel.types';
import { useSidePanelWide } from './use-side-panel-wide';

const EDGE = 'px-4 md:px-6';

export function SidePanel({
  open,
  onClose,
  title,
  head,
  subtitle,
  meta,
  footer,
  size = 'form',
  children,
}: SidePanelProps) {
  const wide = useSidePanelWide();
  const opener = useOpener(open);
  return (
    <Drawer
      {...useOverlay(open, onClose)}
      swipeDirection={wide ? 'right' : 'down'}
      modal={!wide}
      disablePointerDismissal={wide}
    >
      <DrawerContent
        side={wide ? 'right' : 'bottom'}
        finalFocus={opener}
        className={wide && size === 'wide' ? 'max-w-panel-wide' : undefined}
      >
        <div className={`shrink-0 pt-4 pb-3 md:pt-6 ${EDGE}`}>
          <DialogHead
            title={
              head === undefined ? (
                <DrawerTitle>{title}</DrawerTitle>
              ) : (
                <>
                  <DrawerTitle className="rl-spoken-only">{title}</DrawerTitle>
                  {head}
                </>
              )
            }
            subtitle={subtitle}
            onClose={onClose}
          />
        </div>
        {meta === undefined ? null : <div className={`shrink-0 pb-3 ${EDGE}`}>{meta}</div>}
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain pt-1 pb-6 ${EDGE}`}>
          {children}
        </div>
        {footer === undefined ? null : (
          <div
            data-foot=""
            className={`shrink-0 border-0 border-t border-solid border-border py-4 ${EDGE}`}
          >
            {footer}
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
