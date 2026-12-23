import type { CSSProperties, ReactNode, UIEvent } from 'react';
import { useId, useRef, useState } from 'react';
import { classNames } from '../../primitives/class-names';
import { retryOf, surfaceStateOf } from '../UnavailableNote/UnavailableNote.read';
import { OverlayBody } from './OverlayBody';
import { isBodyScrolled, sheetHeaderOf, sheetTucks } from './Sheet.logic';
import type { SheetProps } from './Sheet.types';
import { SheetBackdrop } from './SheetBackdrop';
import { SheetHandle } from './SheetHandle';
import { SheetHeader } from './SheetHeader';
import { SheetMeta } from './SheetMeta';
import { SheetSkeleton } from './SheetSkeleton';
import { readFrameClass, sheetBodyAttrs, sheetPanelAttrs } from './sheet-attrs';
import { useOverlayDismiss } from './use-overlay-dismiss';
import { useSheetDrag } from './use-sheet-drag';

/** Panel geometry that is a live number — z-index and the drag offset — rides in as vars. */
type SheetVars = CSSProperties & Record<`--${string}`, string>;

type WebSheetProps = SheetProps & {
  className?: string;
  style?: CSSProperties;
  bodyStyle?: CSSProperties;
};

/**
 * Bottom sheet — the system's primary overlay (≈180 screens). The backdrop blurs the layer behind
 * and fades it toward white; never a dark scrim. Springs from the bottom edge, 32px top radius
 * (16px functional), e5. Traps focus, restores it on close, closes on Esc.
 *
 * **Two callers, one preferred.** An editor mounts `EditorSurface`, which performs the
 * sheet-on-mobile / panel-on-desktop switch and renders this. Mount `Sheet` directly only for a
 * surface that is a sheet by nature at every width. With `modal={false}` the backdrop, the focus
 * trap and the scroll lock all go — see `EditorSurface` for what that variant is for.
 *
 * **Its states are the system's five** (`SurfaceState`), not a private three: a record the market
 * pack does not cover is `unavailable` — neutral, no retry — and a section with none yet is
 * `empty`, which invites (law 1).
 */
export function Sheet({
  open = true,
  onClose,
  closeLabel,
  title,
  status,
  subtitle,
  subtitleFace = 'sans',
  overline,
  leading,
  headerLook = 'row',
  children,
  meta,
  size = 'auto',
  density = 'expressive',
  handle = true,
  showClose = false,
  dismissible = true,
  dragToDismiss = true,
  bodyScrolls = true,
  modal = true,
  footer = null,
  read,
  loadingLabel,
  errorTitle,
  errorMessage,
  retryLabel,
  emptyTitle,
  emptyMessage,
  emptyScene,
  emptyAction = null,
  unavailableTitle,
  unavailableMessage,
  unavailableAction = null,
  inset = false,
  zIndex = 40,
  labelId,
  className,
  style,
  bodyStyle,
}: WebSheetProps) {
  const state = surfaceStateOf(read);
  const onRetry = retryOf(read);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const autoId = useId();
  /* A caller's own heading names the dialog when there is no `title` — without this the prop could
     only rename an id that already existed, and an icon-header dialog had no name at all. */
  const titleId = labelId ?? `${autoId}-title`;
  const namedBy = labelId ?? (title === undefined ? undefined : titleId);
  const draggable = dragToDismiss && dismissible;
  const { dragY, dragging, onPointerDown } = useSheetDrag(bodyRef, draggable, onClose);

  useOverlayDismiss({ open, panelRef, dismissible, onClose, modal, inset });

  if (!open) {
    return null;
  }

  const header = sheetHeaderOf(handle, showClose, [title, overline, subtitle]);
  const tucks = sheetTucks({
    handle,
    hasTitle: title !== undefined,
    headerLook,
    meta,
    bodyScrolls,
  });
  /* A tucking header is the body's first, sticky row: it holds the top while the rows scroll
     under it, and its title goes up into the handle's row. */
  const headerView = header.drawn ? (
    <SheetHeader
      leading={leading}
      headerLook={headerLook}
      handle={handle}
      bare={header.closeOnly}
      closeLabel={closeLabel}
      onClose={onClose}
      onPointerDown={handle ? undefined : onPointerDown}
      overline={overline}
      scrolled={scrolled}
      showClose={showClose}
      status={status}
      subtitle={subtitle}
      subtitleFace={subtitleFace}
      title={title}
      titleId={titleId}
    />
  ) : null;
  const place = headerPlaceOf(tucks, headerView, title);
  const vars: SheetVars = { '--hg-sheet-z': `${zIndex}`, '--hg-sheet-drag': `${dragY}px` };

  return (
    <>
      {modal ? (
        <SheetBackdrop inset={inset} onClick={dismissible ? onClose : undefined} zIndex={zIndex} />
      ) : null}
      <div
        {...sheetPanelAttrs({ density, dragY, dragging, inset, scrolled, size, tucks })}
        aria-labelledby={namedBy}
        aria-modal={modal ? 'true' : undefined}
        className={classNames('hg-sheet', readFrameClass(read), className)}
        ref={panelRef}
        role="dialog"
        style={{ ...vars, ...style }}
        tabIndex={-1}
      >
        {handle ? (
          <SheetHandle
            draggable={draggable}
            hasHeader={header.row}
            onPointerDown={onPointerDown}
            tucked={place.tucked}
          />
        ) : null}

        {place.top}

        <SheetMeta meta={meta} />

        <div
          {...sheetBodyAttrs(header.row, footer !== null, bodyScrolls)}
          className="hg-sheet-body"
          onScroll={(event: UIEvent<HTMLDivElement>) =>
            setScrolled(isBodyScrolled(event.currentTarget.scrollTop))
          }
          ref={bodyRef}
          style={bodyStyle}
        >
          {place.inBody}
          <OverlayBody
            emptyAction={emptyAction}
            emptyMessage={emptyMessage}
            emptyScene={emptyScene}
            emptyTitle={emptyTitle}
            errorMessage={errorMessage}
            errorTitle={errorTitle}
            onRetry={onRetry}
            retryLabel={retryLabel}
            focusAfter={panelRef}
            skeleton={<SheetSkeleton density={density} label={loadingLabel} />}
            state={state}
            unavailableAction={unavailableAction}
            unavailableClassName="hg-sheet-unavailable"
            unavailableMessage={unavailableMessage}
            unavailableTitle={unavailableTitle}
            variant="sheet"
          >
            {children}
          </OverlayBody>
        </div>

        {footer === null ? null : (
          <div className="hg-sheet-footer">
            <div aria-hidden="true" className="hg-sheet-footer-fade" />
            {footer}
          </div>
        )}
      </div>
    </>
  );
}

/**
 * Where the header goes: a row of its own above the body, or — when its title tucks — the body's
 * first, sticky row, with its title copied into the handle's row.
 */
function headerPlaceOf(
  tucks: boolean,
  view: ReactNode,
  title: string | undefined,
): { top: ReactNode; inBody: ReactNode; tucked?: string } {
  if (tucks) return { top: null, inBody: view, tucked: title };
  return { top: view, inBody: null };
}
