import { useRef } from 'react';
import { cn } from '../../shadcn/cn';
import { Press } from '../../shadcn/press';
import { useFormat } from '../MarketProvider/market-context';
import { rowOf } from './PhotoGallery.logic';
import type { PhotoRowProps } from './PhotoGallery.types';
import { PhotoPicture } from './PhotoPicture';
import { PhotoWindow } from './PhotoWindow';
import { tileOf, usePhotoWindow } from './use-photo-window';

const SQUARE =
  'relative block aspect-square w-full cursor-pointer overflow-hidden rounded-md border-0 bg-muted p-0';

export function PhotoRow({ label, photos, acts, words }: PhotoRowProps) {
  const format = useFormat();
  const frame = useRef<HTMLDivElement>(null);
  const { open, shown } = usePhotoWindow(photos, frame);
  const row = rowOf(photos);
  const next = photos[row.shown.length];
  return (
    <div ref={frame} tabIndex={-1} className="rl-focus-target">
      <ul aria-label={label} className="m-0 grid max-w-80 list-none grid-cols-5 gap-1.5 p-0">
        {row.shown.map((photo, index) => (
          <li key={photo.key}>
            <Press
              {...tileOf(photo)}
              aria-label={words.open(photo.name)}
              onClick={(event) => open(index, event.currentTarget)}
              className={SQUARE}
            >
              <PhotoPicture src={photo.thumb} alt="" lazy />
            </Press>
          </li>
        ))}
        {next === undefined ? null : (
          <li>
            <Press
              {...tileOf(next)}
              dir="ltr"
              aria-label={words.more(row.left)}
              onClick={(event) => open(row.shown.length, event.currentTarget)}
              className={cn(
                SQUARE,
                'text-sm text-muted-foreground tabular-nums hover:text-foreground',
              )}
            >
              {`+${format.number(row.left)}`}
            </Press>
          </li>
        )}
      </ul>
      <PhotoWindow {...shown} acts={acts} words={words} />
    </div>
  );
}
