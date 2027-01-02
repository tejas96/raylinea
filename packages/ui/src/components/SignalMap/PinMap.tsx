import type { Marker } from 'maplibre-gl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../../shadcn/cn';
import type { PinMapProps } from './SignalMap.types';
import { useLand } from './use-land';
import { WideButton } from './WideButton';

const WORLD = { latitude: 20, longitude: 20 };
const FAR = 1;
const TOWN = 11;
const HOUSE = 17;
const PIN = 24;

/** One house on the land. Where it may be put, a press or a drag puts it. */
export function PinMap({ tiles, instead, ...rest }: PinMapProps) {
  const [isBroken, setBroken] = useState(false);
  if (tiles === null || isBroken) return instead;
  return <Land tiles={tiles} {...rest} onBroken={() => setBroken(true)} />;
}

type LandProps = Omit<PinMapProps, 'tiles' | 'instead'> & {
  readonly tiles: string;
  readonly onBroken: () => void;
};

const zoomOf = ({ at, near }: Pick<PinMapProps, 'at' | 'near'>) => {
  if (at !== null) return HOUSE;
  return near === null ? FAR : TOWN;
};

function Land({ label, tiles, at, near, isSmall = false, onPut, onBroken }: LandProps) {
  const { host, map, calm } = useLand({
    tiles,
    center: at ?? near ?? WORLD,
    zoom: zoomOf({ at, near }),
    hasWheel: false,
    onBroken,
  });
  const frame = useRef<HTMLElement>(null);
  const put = useRef(onPut);
  useLayoutEffect(() => {
    put.current = onPut;
  });
  const canPut = onPut !== undefined;
  const spot = at === null ? null : `${at.longitude} ${at.latitude}`;
  const town = near === null ? null : `${near.longitude} ${near.latitude}`;

  useEffect(() => {
    if (map === null || !canPut) return;
    const onPress = ({ lngLat }: { lngLat: { lat: number; lng: number } }) =>
      put.current?.({ latitude: lngLat.lat, longitude: lngLat.lng });
    map.on('click', onPress);
    return () => {
      map.off('click', onPress);
    };
  }, [map, canPut]);

  useEffect(() => {
    if (map === null || spot === null) return;
    const [longitude = 0, latitude = 0] = spot.split(' ').map(Number);
    let marker: Marker | null = null;
    let isGone = false;
    void import('maplibre-gl').then(({ Marker: OnMap }) => {
      if (isGone) return;
      const element = document.createElement('span');
      element.className = 'rl-map-pin';
      element.style.width = `${PIN}px`;
      element.style.height = `${PIN}px`;
      marker = new OnMap({ element, draggable: canPut })
        .setLngLat([longitude, latitude])
        .addTo(map);
      marker.on('dragend', () => {
        const point = marker?.getLngLat();
        if (point !== undefined) put.current?.({ latitude: point.lat, longitude: point.lng });
      });
    });
    return () => {
      isGone = true;
      marker?.remove();
    };
  }, [map, spot, canPut]);

  // A pin put by hand is in view already; one that a search found is not.
  useEffect(() => {
    if (map === null) return;
    const target = spot ?? town;
    if (target === null) return;
    const [longitude = 0, latitude = 0] = target.split(' ').map(Number);
    if (spot !== null && map.getZoom() > TOWN && map.getBounds().contains([longitude, latitude]))
      return;
    const zoom = spot === null ? TOWN : HOUSE;
    map.easeTo({ center: [longitude, latitude], zoom, animate: !calm });
  }, [map, spot, town, calm]);

  return (
    <section
      ref={frame}
      aria-label={label}
      className={cn('rl-map relative w-full overflow-hidden rounded-xl', isSmall ? 'h-48' : 'h-72')}
    >
      {map === null ? <span className="rl-skeleton absolute inset-0" /> : null}
      <div ref={host} className="size-full" />
      {map === null ? null : (
        <div className="absolute end-2 top-2">
          <WideButton of={frame} />
        </div>
      )}
    </section>
  );
}
