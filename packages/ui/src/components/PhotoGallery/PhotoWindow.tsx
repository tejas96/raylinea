import { useDirection } from '@base-ui/react/direction-provider';
import type { TranslatedText } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { AnimatePresence } from 'motion/react';
import { type RefObject, useEffect, useRef } from 'react';
import { onward } from '../../primitives/along-line';
import { useOverlay } from '../../primitives/use-overlay';
import { Dialog, DialogScreen, DialogTitle } from '../../shadcn/dialog';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import { Menu } from '../Menu/Menu';
import { PhotoFacts } from './PhotoFacts';
import type { PhotoAt } from './PhotoGallery.logic';
import type { Photo, PhotoActs } from './PhotoGallery.types';
import { PhotoSlide } from './PhotoSlide';
import { PhotoStrip } from './PhotoStrip';
import type { PhotoHold } from './use-photo-hold';
import { usePhotoKeys } from './use-photo-keys';

export interface PhotoWindowProps {
  photos: readonly Photo[];
  /** The photo in it; `null` while it is shut. */
  at: PhotoAt | null;
  /** The tile it was opened from. */
  from: DOMRect | null;
  onAt: (at: PhotoAt | null) => void;
  /** What the keyboard goes back to: the tile of the photo that was last in it. */
  onLeft: () => HTMLElement | null;
  acts: PhotoActs | undefined;
}

export function PhotoWindow({ photos, at, from, onAt, onLeft, acts }: PhotoWindowProps) {
  const screen = useRef<HTMLDivElement>(null);
  const photo = at === null ? undefined : photos[at.index];

  const go = (to: number): boolean => {
    const next = photos[to];
    if (at === null || next === undefined || to === at.index) return false;
    onAt({ key: next.key, index: to, way: to > at.index ? 1 : -1, near: false });
    return true;
  };
  const { onKeyDown, hold } = usePhotoKeys({ at, count: photos.length, go });
  return (
    <Dialog {...useOverlay(photo !== undefined, () => onAt(null))}>
      {/* The screen itself hears the keys: the focus falls on it when what held it goes with a photo. */}
      <DialogScreen
        ref={screen}
        initialFocus={screen}
        finalFocus={onLeft}
        onKeyDown={onKeyDown}
        className="flex flex-col"
      >
        {at === null || photo === undefined ? null : (
          <PhotoView {...{ photos, photo, at, from, onAt, go, hold, acts }} />
        )}
      </DialogScreen>
    </Dialog>
  );
}

interface PhotoViewProps extends Omit<PhotoWindowProps, 'onLeft'> {
  photo: Photo;
  at: PhotoAt;
  go: (to: number) => boolean;
  hold: RefObject<PhotoHold | null>;
}

/** The photo, what it shows over it, its facts and the others under it. */
function PhotoView({ photos, photo, at, from, onAt, go, hold, acts }: PhotoViewProps) {
  const t = useT();
  const { index: place, way, near } = at;
  const side = way * onward(useDirection());
  const many = photos.length > 1;
  const onNear = (next: boolean) => onAt({ ...at, near: next });
  useNextRead(photos[place + 1], photos[place - 1]);
  const items = acts?.(photo) ?? [];

  return (
    <>
      <div className="flex shrink-0 items-center gap-1 py-3 ps-4 pe-2 md:ps-6 md:pe-4">
        {/* Heard as the photo changes: the keyboard stays on the window. */}
        <div role="status" className="flex min-w-0 flex-1 items-baseline gap-3">
          <DialogTitle className="truncate">{photo.name}</DialogTitle>
          {many ? (
            <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
              {t('photos.place', { at: place + 1, total: photos.length })}
            </span>
          ) : null}
        </div>
        <IconButton
          variant="ghost"
          label={near ? t('photos.zoomOut') : t('photos.zoomIn')}
          onClick={() => onNear(!near)}
        >
          <ShellGlyph name={near ? 'zoom-out' : 'zoom-in'} size="md" tone="current" />
        </IconButton>
        {items.length === 0 ? null : (
          <Menu items={items} label={t('list.acts', { name: photo.name })} />
        )}
        <IconButton variant="ghost" label={t('common.close')} onClick={() => onAt(null)}>
          <ShellGlyph name="close" size="md" tone="current" />
        </IconButton>
      </div>
      <div className="flex min-h-0 flex-1 items-center gap-2 px-4">
        <Step to={place - 1} {...{ many, photos, go }} label={t('photos.previous')} back />
        <div className="relative h-full min-w-0 flex-1 overflow-hidden rounded-lg">
          <AnimatePresence initial={from === null ? undefined : false} custom={side}>
            <PhotoSlide
              key={photo.key}
              photo={photo}
              side={side}
              near={near}
              onNear={onNear}
              onStep={many ? (step) => go(place + step) : undefined}
              from={way === 0 ? from : null}
              hold={hold}
            />
          </AnimatePresence>
        </div>
        <Step to={place + 1} {...{ many, photos, go }} label={t('photos.next')} />
      </div>
      <div className="flex shrink-0 flex-col items-center gap-3 px-4 pt-3 pb-4">
        <PhotoFacts photo={photo} whole />
        {many ? <PhotoStrip photos={photos} place={place} onPlace={go} /> : null}
      </div>
    </>
  );
}

interface StepProps {
  to: number;
  many: boolean;
  photos: readonly Photo[];
  go: (to: number) => void;
  label: TranslatedText;
  back?: boolean;
}

/** To the photo beside it. On a narrow window a swipe and the strip do it, and the photo has the room. */
function Step({ to, many, photos, go, label, back = false }: StepProps) {
  if (!many) return null;
  return (
    <span className="max-md:hidden">
      <IconButton
        variant="ghost"
        label={label}
        disabled={photos[to] === undefined}
        onClick={() => go(to)}
      >
        <ShellGlyph name={back ? 'chevron-left' : 'chevron-right'} size="md" tone="current" />
      </IconButton>
    </span>
  );
}

/** Reads the photos on both sides, so the next press has its picture. */
function useNextRead(...photos: readonly (Photo | undefined)[]) {
  const [next, back] = photos.map((photo) => photo?.src);
  useEffect(() => {
    for (const src of [next, back]) if (src !== undefined) new Image().src = src;
  }, [next, back]);
}
