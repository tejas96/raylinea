import { SiteMapScreen } from '@raylinea/studio/studio/site-map';
import { GOOGLE_MAPS_KEY } from '../../../../lib/env';

/**
 * Route entry for /embed/site-map — routing only. In the open group: the phone app's web view has
 * no web session, and the page holds no company's data. `?whole=1`: the app's big
 * map.
 */
export default async function SiteMapPage({
  searchParams,
}: {
  searchParams: Promise<{ whole?: string }>;
}) {
  const { whole } = await searchParams;
  return <SiteMapScreen mapsKey={GOOGLE_MAPS_KEY} whole={whole === '1'} />;
}
