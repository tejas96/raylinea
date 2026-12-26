'use client';
import { SiteMapTiles } from '../components/SitePinTiles';
import { useSiteMapHost } from '../hooks/use-site-map-host';

import '../studio.css';

/**
 * The site map page: the map under the pin and nothing else, for a phone's web view
 * to show inside Site details. The app around it draws the pin, the words and the buttons; this
 * page holds no customer fact and reads none — the point arrives as a message from its host.
 * `whole`: the app's big map, where one finger moves the map.
 */
export function SiteMapScreen({
  whole = false,
  mapsKey,
}: {
  whole?: boolean;
  /** The browser key of the live map: this page stands alone, so it takes it from its route. */
  mapsKey: string | undefined;
}) {
  const host = useSiteMapHost(mapsKey !== undefined);
  return (
    <main className="hg-studio-map-page">
      {mapsKey === undefined || host.point === null ? null : (
        <SiteMapTiles
          pin={host.point}
          shown={host.shown}
          onMove={host.moved}
          onFailed={host.failed}
          mapKey={mapsKey}
          touch
          whole={whole}
        />
      )}
    </main>
  );
}
