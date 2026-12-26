import type { ReactNode } from 'react';
import styles from './over.module.css';

/** The size of the drawing of a wide picture. Its height is the height of the tall cut too. */
export const sheet = { width: 1600, height: 900 } as const;

type Crop = { from: number; share: number };
type Props = {
  /** The part of the wide picture that its tall cut shows. Without it only the wide picture shows. */
  crop?: Crop;
  children: ReactNode;
};

/** The view box of a drawing on the wide picture, or on its tall cut. */
export function viewBox(crop: Crop = { from: 0, share: 1 }) {
  return `${crop.from * sheet.width} 0 ${crop.share * sheet.width} ${sheet.height}`;
}

/** Lines and colours on a picture, in the places of the wide one. They fill the box as the picture does. */
export function Over({ crop, children }: Props) {
  const box = { className: styles.over, preserveAspectRatio: 'xMidYMid slice' } as const;
  return (
    <>
      <svg {...box} viewBox={viewBox()} data-form={crop && 'wide'} aria-hidden="true">
        {children}
      </svg>
      {crop && (
        <svg {...box} viewBox={viewBox(crop)} data-form="tall" aria-hidden="true">
          {children}
        </svg>
      )}
    </>
  );
}
