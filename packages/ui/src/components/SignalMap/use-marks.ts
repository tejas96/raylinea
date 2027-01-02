import type { Translate } from '@raylinea/i18n';
import type { Map as LandMap, Marker } from 'maplibre-gl';
import { type RefObject, useEffect } from 'react';
import { cornersOf, type MapMark, marksOf } from './SignalMap.logic';
import type { MapPin } from './SignalMap.types';

/** So near a single house is looked at, and no nearer. */
export const NEAR_ZOOM = 14;
export const ROOM = 64;
const ONE = 24;
const MANY = 32;
const MOST = 99;

/** What the marks ask of the page, as it is now. */
interface Reader {
  readonly t: Translate;
  readonly calm: boolean;
  readonly onOpen: (key: string) => void;
  readonly onView?: (keys: readonly string[]) => void;
}

/** Keeps the marks of what is in view on the map, each time it comes to rest. */
export function useMarks(
  map: LandMap | null,
  pins: readonly MapPin[],
  reader: RefObject<Reader>,
): void {
  useEffect(() => {
    if (map === null) return;
    let stop: (() => void) | null = null;
    let isGone = false;
    void import('maplibre-gl').then(({ Marker: OnMap }) => {
      if (isGone) return;
      const shown = new Map<string, Marker>();
      const put = (mark: MapMark) => {
        const element = buttonOf(mark, {
          said: reader.current.t('map.several', { count: mark.pins.length }),
          onPress: () => pressOn(map, mark, reader.current),
        });
        const at: [number, number] = [mark.longitude, mark.latitude];
        shown.set(mark.key, new OnMap({ element }).setLngLat(at).addTo(map));
      };
      const draw = () => {
        const view = map.getBounds();
        const isIn = ({ longitude, latitude }: Pick<MapPin, 'latitude' | 'longitude'>) =>
          view.contains([longitude, latitude]);
        const marks = marksOf(pins, map.getZoom()).filter(isIn);
        dropOthers(shown, new Set(marks.map(({ key }) => key)));
        for (const mark of marks) if (!shown.has(mark.key)) put(mark);
        reader.current.onView?.(pins.filter(isIn).map(({ key }) => key));
      };
      draw();
      map.on('moveend', draw);
      stop = () => {
        map.off('moveend', draw);
        dropOthers(shown, new Set());
      };
    });
    return () => {
      isGone = true;
      stop?.();
    };
  }, [map, pins, reader]);
}

function dropOthers(shown: Map<string, Marker>, stay: ReadonlySet<string>) {
  for (const [key, marker] of shown) {
    if (stay.has(key)) continue;
    marker.remove();
    shown.delete(key);
  }
}

/** One house opens it; a crowd comes nearer until its houses stand apart. */
function pressOn(map: LandMap, { pins }: MapMark, { onOpen, calm }: Reader) {
  const [first, ...others] = pins;
  if (first !== undefined && others.length === 0) {
    onOpen(first.key);
    return;
  }
  const corners = cornersOf(pins);
  if (corners !== null)
    map.fitBounds(corners, { padding: ROOM, maxZoom: NEAR_ZOOM, animate: !calm });
}

interface MarkInput {
  readonly said: string;
  readonly onPress: () => void;
}

/** The map places plain elements of its own, outside React. */
function buttonOf({ pins, signal }: MapMark, { said, onPress }: MarkInput): HTMLButtonElement {
  const element = document.createElement('button');
  const [first, ...others] = pins;
  const isOne = others.length === 0;
  const size = `${isOne ? ONE : MANY}px`;
  element.type = 'button';
  element.className = 'rl-map-pin rl-text';
  element.dataset.variant = 'caption';
  element.dataset.signal = signal;
  element.dataset.approximate = String(pins.every(({ isApproximate }) => isApproximate));
  element.style.width = size;
  element.style.height = size;
  element.title = isOne ? [first?.name, first?.about].filter(Boolean).join(', ') : said;
  element.setAttribute('aria-label', element.title);
  if (!isOne) element.textContent = pins.length > MOST ? `${MOST}+` : String(pins.length);
  element.addEventListener('click', onPress);
  return element;
}
