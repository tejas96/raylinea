import { useShouldReduceMotion } from '@animate-ui/react/utils/motion';
import { useT } from '@raylinea/i18n/react';
import { useEffect, useRef } from 'react';
import { cn } from '../../shadcn/cn';
import { Press } from '../../shadcn/press';
import type { Photo } from './PhotoGallery.types';
import { PhotoPicture } from './PhotoPicture';

interface PhotoStripProps {
  photos: readonly Photo[];
  place: number;
  onPlace: (place: number) => void;
}

/** All the photos, small, the open one in a ring and in the middle where there is the room. */
export function PhotoStrip({ photos, place, onPlace }: PhotoStripProps) {
  const t = useT();
  const calm = useShouldReduceMotion();
  const row = useRef<HTMLUListElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const jump = first.current || calm;
    first.current = false;
    const press = row.current?.children[place]?.querySelector('button');
    if (press === null || press === undefined) return;
    press.scrollIntoView({
      behavior: jump ? 'instant' : 'smooth',
      block: 'nearest',
      inline: 'center',
    });
    // The arrows walk the whole window, so the focus goes along only where it stood in the row.
    if (row.current?.contains(document.activeElement)) press.focus({ preventScroll: true });
  }, [place, calm]);
  return (
    <ul
      ref={row}
      aria-label={t('photos.all')}
      className="m-0 flex max-w-full list-none gap-1.5 overflow-x-auto overscroll-contain p-1"
    >
      {photos.map((photo, index) => (
        <li key={photo.key} className="shrink-0">
          <Press
            aria-label={t('photos.open', { name: photo.name })}
            aria-current={index === place ? 'true' : undefined}
            // One stop for the Tab key: the arrows do the rest.
            tabIndex={index === place ? 0 : -1}
            onClick={() => onPlace(index)}
            className={cn(
              'relative block size-12 cursor-pointer overflow-hidden rounded-sm border-0 bg-muted p-0 transition-opacity',
              index === place
                ? 'outline-2 outline-offset-2 outline-chosen'
                : 'opacity-60 hover:opacity-100',
            )}
          >
            <PhotoPicture src={photo.thumb} alt="" lazy />
          </Press>
        </li>
      ))}
    </ul>
  );
}
