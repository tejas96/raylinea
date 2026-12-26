'use client';

import { type MotionValue, motion, useMotionValueEvent, useTransform } from 'motion/react';
import { useState } from 'react';
import { films, tallCrop, tallFilm } from '../../_film/films';
import { sheet, viewBox } from '../../_film/Over';
import { useMedia } from '../../_ui/use-media';
import places from './places.json';
import styles from './tracing.module.css';

type Point = readonly number[];
type Props = {
  /** How much of the outline is drawn, from 0 to 1. */
  drawn: MotionValue<number>;
  /** The place of the camera, so the lines stay on the roof. */
  position: MotionValue<number>;
  pin: boolean;
};

const { width: wide, height: high } = sheet;
/** The ridge goes from this corner to the last one. */
const ridgeCorner = 2;
const ridgeFrom = 0.8;

/** The pin and the roof lines, with six corners, or four when the far side of the roof is out of sight.
 * They are drawn here and not in the pictures, so they stay sharp. */
export function Tracing({ drawn, position, pin }: Props) {
  const isTall = useMedia(tallFilm);
  const [index, setIndex] = useState(0);
  const last = films.roof.wide - 1;
  // The places are for the wide pictures. A phone shows fewer, so its picture is found first.
  const shows = films.roof[isTall ? 'tall' : 'wide'] - 1;
  useMotionValueEvent(position, 'change', (now) =>
    setIndex(Math.round((Math.round(now * shows) / shows) * last)),
  );
  const corners = (places.outline[index] ?? places.outline[0] ?? []) as readonly Point[];
  const dots = useTransform(drawn, [0, 1], [0, corners.length]);
  const ridgeDrawn = useTransform(drawn, [ridgeFrom, 1], [0, 1]);
  const [shown, setShown] = useState(0);
  useMotionValueEvent(dots, 'change', (now) => setShown(Math.ceil(now)));
  const line = (points: readonly Point[]) =>
    `M${points.map(([x = 0, y = 0]) => `${x * wide} ${y * high}`).join('L')}`;
  const outline = `${line(corners)}Z`;
  const ridge = line([...corners.slice(ridgeCorner, ridgeCorner + 1), ...corners.slice(-1)]);
  const [pinX = 0, pinY = 0] = places.pin;
  return (
    <svg
      className={styles.tracing}
      viewBox={viewBox(isTall ? tallCrop.roof : undefined)}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <motion.path className={styles.under} d={outline} style={{ pathLength: drawn }} />
      <motion.path className={styles.line} d={ridge} style={{ pathLength: ridgeDrawn }} />
      <motion.path className={styles.line} d={outline} style={{ pathLength: drawn }} />
      {corners.map(([x = 0, y = 0], corner) => (
        <circle
          // biome-ignore lint/suspicious/noArrayIndexKey: a corner is its place in the outline.
          key={corner}
          className={styles.corner}
          data-on={corner < shown}
          cx={x * wide}
          cy={y * high}
          r={9}
        />
      ))}
      <g
        className={styles.pin}
        data-on={pin}
        transform={`translate(${pinX * wide} ${pinY * high})`}
      >
        <path d="M0 0c-16-22-26-33-26-50a26 26 0 0 1 52 0c0 17-10 28-26 50Z" />
        <circle cy={-50} r={9} />
      </g>
    </svg>
  );
}
