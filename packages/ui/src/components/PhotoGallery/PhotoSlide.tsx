import { spring, useShouldReduceMotion, useTempoTransition } from '@animate-ui/react/utils/motion';
import { useT } from '@raylinea/i18n/react';
import { motion } from 'motion/react';
import type { RefObject } from 'react';
import { cn } from '../../shadcn/cn';
import { fitOf } from './PhotoGallery.logic';
import type { Photo } from './PhotoGallery.types';
import { PhotoPicture } from './PhotoPicture';
import { type PhotoHold, usePhotoHold } from './use-photo-hold';

interface PhotoSlideProps {
  photo: Photo;
  /** The side it comes from; the one before it leaves to the other: 1 the right, -1 the left, 0 neither. */
  side: number;
  near: boolean;
  onNear: (near: boolean) => void;
  /** To the photo beside it: whether there is one. Left out where this is the only one. */
  onStep: ((step: 1 | -1) => boolean) | undefined;
  from: DOMRect | null;
  hold: RefObject<PhotoHold | null>;
}

/** How far to its side a photo starts, as a share of the room. */
const ASIDE = 12;

const SLIDE = {
  in: (side: number) => ({ opacity: 0, x: `${side * ASIDE}%` }),
  here: { opacity: 1, x: '0%' },
  out: (side: number) => ({ opacity: 0, x: `${side * -ASIDE}%` }),
};
const FADE = { in: { opacity: 0 }, here: { opacity: 1 }, out: { opacity: 0 } };

/** The photo in the window, as big as its room lets it be. */
export function PhotoSlide({ photo, side, onStep, ...held }: PhotoSlideProps) {
  const t = useT();
  const calm = useShouldReduceMotion();
  const slide = useTempoTransition(spring.slide);
  const { near } = held;
  const { room, box, style, reach, take, press, letGo } = usePhotoHold({
    ...held,
    onStep: (step) => onStep?.(step) ?? false,
  });
  return (
    <motion.div
      ref={room}
      custom={side}
      variants={calm ? FADE : SLIDE}
      initial="in"
      animate="here"
      exit="out"
      transition={slide}
      className="absolute inset-0 grid place-items-center [container-type:size]"
    >
      <motion.div
        ref={box}
        // A press on it is the eye's: the keyboard has the same act in the window's head.
        tabIndex={-1}
        drag={near ? true : onStep === undefined ? false : 'x'}
        dragConstraints={
          near ? { left: -reach.x, right: reach.x, top: -reach.y, bottom: reach.y } : undefined
        }
        dragElastic={0.1}
        dragMomentum={false}
        // It never takes the focus: Enter on it would be a press at the window's corner.
        onMouseDown={(event) => event.preventDefault()}
        onPointerDown={(event) => take({ x: event.clientX, y: event.clientY })}
        onDragEnd={(event, info) => letGo(info, event.type === 'pointercancel')}
        onTap={(event) => {
          if (event instanceof PointerEvent) press({ x: event.clientX, y: event.clientY });
        }}
        style={{ ...fitOf(photo), ...style }}
        className={cn(
          'relative overflow-hidden rounded-lg bg-muted outline-none!',
          // Two fingers still bring the whole window near.
          near ? 'cursor-zoom-out touch-none!' : 'cursor-zoom-in touch-pan-y! touch-pinch-zoom!',
        )}
      >
        <PhotoPicture src={photo.thumb} alt="" whole />
        <PhotoPicture src={photo.src} alt={photo.name} broken={t('photos.broken')} whole />
      </motion.div>
    </motion.div>
  );
}
