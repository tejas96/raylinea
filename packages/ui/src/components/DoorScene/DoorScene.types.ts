import type { ReactNode } from 'react';

/** The drawing behind the door of the product: one line that is the ground and a house on it. */
export interface DoorSceneProps {
  /** Whether the panel is on the roof yet. It is laid down as this turns true. */
  readonly hasPanel?: boolean;
}

export interface DoorFrameProps extends DoorSceneProps {
  /** The title, and the one form under it. */
  readonly children: ReactNode;
  /** Under the ground: the language. */
  readonly foot: ReactNode;
}
