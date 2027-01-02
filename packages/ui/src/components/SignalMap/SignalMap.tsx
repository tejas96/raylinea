import { useT } from '@raylinea/i18n/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import { cornersOf } from './SignalMap.logic';
import type { SignalMapProps } from './SignalMap.types';
import { useLand } from './use-land';
import { NEAR_ZOOM, ROOM, useMarks } from './use-marks';

/** The whole world, until the pins say where to look. */
const WORLD = { latitude: 20, longitude: 20 };
const FAR = 1;

/** Houses on the land. What is late is red and is seen first; a crowd is one mark with its number. */
export function SignalMap({ tiles, instead, onAway, ...rest }: SignalMapProps) {
  const [isBroken, setBroken] = useState(false);
  if (tiles === null || isBroken) return instead;
  return (
    <Land
      tiles={tiles}
      {...rest}
      onBroken={() => {
        setBroken(true);
        onAway?.();
      }}
    />
  );
}

type LandProps = Omit<SignalMapProps, 'tiles' | 'instead' | 'onAway'> & {
  readonly tiles: string;
  readonly onBroken: () => void;
};

function Land({ label, tiles, pins, onOpen, onView, onBroken }: LandProps) {
  const t = useT();
  const { host, map, calm } = useLand({ tiles, center: WORLD, zoom: FAR, onBroken });
  const now = useRef({ onOpen, onView, t, calm });
  useLayoutEffect(() => {
    now.current = { onOpen, onView, t, calm };
  });
  const corners = JSON.stringify(cornersOf(pins));
  const showAll = (animate: boolean) => {
    const box = cornersOf(pins);
    if (box !== null) map?.fitBounds(box, { padding: ROOM, maxZoom: NEAR_ZOOM, animate });
  };
  useEffect(() => {
    const box = JSON.parse(corners) as ReturnType<typeof cornersOf>;
    if (map === null || box === null) return;
    map.fitBounds(box, { padding: ROOM, maxZoom: NEAR_ZOOM, animate: false });
  }, [map, corners]);
  useMarks(map, pins, now);
  const frame = useRef<HTMLElement>(null);
  const turnWide = () => {
    if (document.fullscreenElement !== null) void document.exitFullscreen();
    else void frame.current?.requestFullscreen?.();
  };
  return (
    <section
      ref={frame}
      aria-label={label}
      className="rl-map relative h-[60dvh] w-full overflow-hidden rounded-xl bg-track md:h-[calc(100dvh-20rem)] md:min-h-96"
    >
      {map === null ? <span className="rl-skeleton absolute inset-0" /> : null}
      <div ref={host} className="size-full" />
      {map === null ? null : (
        <div className="absolute end-2 top-2 flex flex-col gap-2">
          <IconButton variant="surface" label={t('map.wide')} onClick={turnWide}>
            <ShellGlyph name="expand" size="sm" />
          </IconButton>
          <IconButton variant="surface" label={t('map.all')} onClick={() => showAll(!calm)}>
            <ShellGlyph name="recentre" size="sm" />
          </IconButton>
        </div>
      )}
    </section>
  );
}
