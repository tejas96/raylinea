'use client';

import { animate, type MotionValue, useInView, useMotionValueEvent } from 'motion/react';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useCalm, useMedia } from '../_ui/use-media';
import styles from './film.module.css';
import { type FilmName, type Form, films, pictureAt, tallFilm } from './films';
import { usePictures } from './use-pictures';

type Props = {
  film: FilmName;
  /** 0 is the first picture and 1 the last. */
  position: MotionValue<number>;
  label: string;
  /** The place that stands still when the visitor asks for less motion, and before the pictures come. */
  still: number;
  /** The visitor moves it with a slider, so it also runs with less motion. */
  byHand?: boolean;
  className?: string;
  children?: ReactNode;
};

const firstHalf = 0.4;
const secondHalf = 0.6;
const rest = 90;
const settle = { duration: 0.22, ease: 'easeOut' } as const;

/** Two neighbours mix only in the middle between them, so a moving edge does not show twice. */
function mix(part: number) {
  return Math.min(1, Math.max(0, (part - firstHalf) / (secondHalf - firstHalf)));
}

/** The nearest place where one picture shows alone. */
function wholePicture(film: FilmName, form: Form, at: number) {
  const steps = films[film][form] - 1;
  return Math.round(at * steps) / Math.max(1, steps);
}

function nearest(pictures: readonly (HTMLImageElement | undefined)[], index: number) {
  for (let away = 0; away < pictures.length; away += 1) {
    const picture = pictures[index - away] ?? pictures[index + away];
    if (picture) return picture;
  }
}

/** Draws rendered pictures at the place that a scroll or a finger gives. */
export function Film({ film, position, label, still, byHand, className, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tall = useMedia(tallFilm);
  const form = tall === undefined ? undefined : tall ? 'tall' : 'wide';
  const calm = useCalm();
  const near = useInView(box, { margin: '80% 0px', once: true });
  const { pictures, ready } = usePictures(film, form, near && (!calm || byHand === true));
  const [drawn, setDrawn] = useState(false);
  const last = useRef<number>(undefined);

  const draw = useCallback(
    (at: number) => {
      last.current = at;
      const context = canvas.current?.getContext('2d');
      if (!context || !form) return;
      const place = Math.min(1, Math.max(0, at)) * (films[film][form] - 1);
      const index = Math.floor(place);
      const first = nearest(pictures.current, index);
      if (!first) return;
      const { canvas: sheet } = context;
      if (sheet.width !== first.naturalWidth) {
        sheet.width = first.naturalWidth;
        sheet.height = first.naturalHeight;
      }
      const next = pictures.current[index + 1];
      const amount = next ? mix(place - index) : 0;
      // Both shares add up to one whole picture, so a cut-out also keeps a clean edge.
      context.clearRect(0, 0, sheet.width, sheet.height);
      context.globalCompositeOperation = 'lighter';
      context.globalAlpha = 1 - amount;
      context.drawImage(first, 0, 0);
      if (next && amount > 0) {
        context.globalAlpha = amount;
        context.drawImage(next, 0, 0);
      }
      setDrawn(true);
    },
    [film, form, pictures],
  );

  // Each new picture can be nearer to the place that shows now.
  useEffect(() => {
    if (ready > 0 && form) draw(last.current ?? wholePicture(film, form, position.get()));
  }, [ready, draw, position, film, form]);
  // Between two pictures everything shows twice. So when the move stops, it ends on the nearer one.
  const stopping = useRef<{ wait?: number; end?: () => void }>({});
  useMotionValueEvent(position, 'change', (now) => {
    stopping.current.end?.();
    window.clearTimeout(stopping.current.wait);
    draw(now);
    if (!form) return;
    const goal = wholePicture(film, form, now);
    stopping.current.wait = window.setTimeout(() => {
      const move = animate(now, goal, { ...settle, onUpdate: draw });
      stopping.current.end = () => move.stop();
    }, rest);
  });
  useEffect(
    () => () => {
      stopping.current.end?.();
      window.clearTimeout(stopping.current.wait);
    },
    [],
  );

  return (
    <div ref={box} className={`${styles.film} ${className ?? ''}`}>
      <picture>
        <source media={tallFilm} srcSet={pictureAt(film, 'tall', still)} />
        <img src={pictureAt(film, 'wide', still)} alt={label} loading="lazy" />
      </picture>
      <canvas ref={canvas} data-drawn={drawn} />
      {children}
    </div>
  );
}
