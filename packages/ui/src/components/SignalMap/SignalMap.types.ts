import type { TranslatedText } from '@raylinea/contracts';
import type { StepUrgency } from '@raylinea/domain';
import type { ReactNode } from 'react';

export interface MapPoint {
  readonly latitude: number;
  readonly longitude: number;
}

/** What waits for somebody, what is late, and what has time. */
export type MapSignal = StepUrgency;

export interface MapPin extends MapPoint {
  readonly key: string;
  /** whose house it is. */
  readonly name: string;
  /** the quarter and the town. */
  readonly about?: string;
  readonly signal: MapSignal;
  /** It stands for the town or the post code: drawn as a ring, not as a point. */
  readonly isApproximate: boolean;
}

interface MapBase {
  readonly label: TranslatedText;
  /** The address of the pictures, with `{z}`, `{x}` and `{y}`; `null` where the company shows none. */
  readonly tiles: string | null;
  /** Stands in for the map where it cannot be drawn. */
  readonly instead: ReactNode;
}

export interface SignalMapProps extends MapBase {
  readonly pins: readonly MapPin[];
  readonly onOpen: (key: string) => void;
  /** The keys of those in view, each time the map has come to rest. */
  readonly onView?: (keys: readonly string[]) => void;
  /** The map cannot be drawn, and `instead` stands there. */
  readonly onAway?: () => void;
}

export interface PinMapProps extends MapBase {
  /** Where the pin stands; `null` while there is none. */
  readonly at: MapPoint | null;
  /** Where to look while there is no pin: the town, or the country. */
  readonly near: MapPoint | null;
  /** Beside other facts, where it only reminds of the place. */
  readonly isSmall?: boolean;
  /** A press on the map or a drag of the pin. Without it the map only shows. */
  readonly onPut?: (point: MapPoint) => void;
}
