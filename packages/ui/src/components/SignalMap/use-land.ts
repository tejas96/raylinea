import type { Map as LandMap } from 'maplibre-gl';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../primitives/use-reduced-motion';
import type { MapPoint } from './SignalMap.types';

interface LandInput {
  readonly tiles: string;
  readonly center: MapPoint;
  readonly zoom: number;
  readonly hasWheel?: boolean;
  readonly onBroken: () => void;
}

/** One map in one box, for as long as the box is there. */
export function useLand({ tiles, center, zoom, hasWheel = true, onBroken }: LandInput): {
  readonly host: RefObject<HTMLDivElement | null>;
  readonly map: LandMap | null;
  readonly calm: boolean;
} {
  const host = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<LandMap | null>(null);
  const calm = useReducedMotion();
  const first = useRef({ center, zoom, hasWheel, onBroken });
  useEffect(() => {
    const box = host.current;
    if (box === null) return;
    let close: (() => void) | null = null;
    let isGone = false;
    import('./open-map')
      .then(({ openMap }) => {
        if (isGone) return;
        const opened = openMap({ host: box, tiles, ...first.current });
        close = opened.close;
        setMap(opened.map);
      })
      .catch(() => first.current.onBroken());
    return () => {
      isGone = true;
      setMap(null);
      close?.();
    };
  }, [tiles]);
  return { host, map, calm };
}
