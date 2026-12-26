'use client';
import { Pressable, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';

/**
 * A choice of the Panels step as a small drawing with its name, in the Objects
 * step's own tile: what is put on a roof, and how panels are added.
 */
export function StudioArtTile({
  name,
  count = 0,
  on = false,
  onPress,
  children,
}: {
  name: string;
  /** How many stand on the roof, on the drawing's corner. */
  count?: number;
  on?: boolean;
  onPress: () => void;
  /** The drawing, on 64 by 40, in the text's own colour. */
  children: ReactNode;
}) {
  const format = useFormat();
  return (
    <Pressable
      className="hg-studio-object-tile hg-art-tile"
      accessibilityState={{ selected: on }}
      onPress={onPress}
    >
      <span className="hg-studio-object-thumb">
        <svg width="64" height="40" viewBox="0 0 64 40" aria-hidden="true">
          {children}
        </svg>
        {count === 0 ? null : <span className="hg-art-tile-count">{format.number(count)}</span>}
      </span>
      <span className="hg-studio-object-name">{name}</span>
    </Pressable>
  );
}
