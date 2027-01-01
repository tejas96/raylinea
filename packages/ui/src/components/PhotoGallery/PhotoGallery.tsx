import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { type FocusAfter, useFocusWhenLeaving } from '../../primitives/FocusAfter';
import { useLastReady } from '../../primitives/use-last-ready';
import { Press } from '../../shadcn/press';
import { Menu } from '../Menu/Menu';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import { PhotoFacts } from './PhotoFacts';
import type { Photo, PhotoActs, PhotoGalleryProps, PhotoWords } from './PhotoGallery.types';
import { PhotoPicture } from './PhotoPicture';
import { PhotoWindow } from './PhotoWindow';
import { tileOf, usePhotoWindow } from './use-photo-window';

/** As many tiles to a line as its own room holds: five at the most, two beside a thumb. */
const TILES =
  'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(max(--spacing(36),18%),1fr))] gap-x-3 gap-y-5 p-0';

const NONE: readonly Photo[] = [];

export function PhotoGallery({ label, photos, acts, empty, words }: PhotoGalleryProps) {
  const frame = useRef<HTMLDivElement>(null);
  const all = useLastReady(photos) ?? NONE;
  const { open, shown } = usePhotoWindow(all, frame);
  return (
    <div ref={frame} tabIndex={-1} className="rl-focus-target">
      <ReadFrame read={photos} isNone={(list) => list.length === 0} empty={empty} words={words}>
        {(list) =>
          list === null ? (
            <Waiting />
          ) : (
            <ul aria-label={label} className={TILES}>
              <AnimatePresence initial={false}>
                {list.map((photo, index) => (
                  <Tile
                    key={photo.key}
                    photo={photo}
                    acts={acts}
                    words={words}
                    focusAfter={frame}
                    onOpen={(tile) => open(index, tile)}
                  />
                ))}
              </AnimatePresence>
            </ul>
          )
        }
      </ReadFrame>
      <PhotoWindow {...shown} acts={acts} words={words} />
    </div>
  );
}

interface TileProps {
  photo: Photo;
  acts: PhotoActs | undefined;
  words: PhotoWords;
  /** What takes the focus when the photo is deleted by its own menu. */
  focusAfter: FocusAfter;
  onOpen: (tile: HTMLElement) => void;
}

/** One photo: what it shows, and when, or what is wrong with it. */
function Tile({ photo, acts, words, focusAfter, onOpen }: TileProps) {
  const tile = useRef<HTMLLIElement>(null);
  useFocusWhenLeaving(tile, focusAfter);
  const items = acts?.(photo) ?? [];
  return (
    <motion.li
      ref={tile}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex min-w-0 flex-col gap-2"
    >
      <Press
        {...tileOf(photo)}
        aria-label={words.open(photo.name)}
        onClick={(event) => onOpen(event.currentTarget)}
        className="relative block aspect-4/3 w-full cursor-pointer overflow-hidden rounded-lg border-0 bg-muted p-0"
      >
        <PhotoPicture src={photo.thumb} alt="" broken={words.broken} lazy />
      </Press>
      <div className="flex items-start gap-1">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm text-pretty wrap-anywhere text-foreground">{photo.name}</span>
          <PhotoFacts photo={photo} />
        </div>
        {items.length === 0 ? null : (
          <span className="-my-2 -me-2 shrink-0">
            <Menu items={items} label={words.acts(photo.name)} />
          </span>
        )}
      </div>
    </motion.li>
  );
}

const WAITS = [0, 1, 2, 3] as const;

function Waiting() {
  return (
    <div aria-hidden="true" className={TILES}>
      {WAITS.map((tile) => (
        <div key={tile} className="flex flex-col gap-2">
          <span className="rl-skeleton aspect-4/3 w-full rounded-lg" />
          <span className="rl-skeleton h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}
