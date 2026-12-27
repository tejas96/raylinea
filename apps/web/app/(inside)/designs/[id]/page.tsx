import type { Viewport } from 'next';
import { SITE_DETAILS_FROM_PROPOSALS } from '../../../../features/shell';
import { DesignScreen } from '../../../../features/studio';

/**
 * The studio is a map: a pinch zooms the map, never the page, so the bars and buttons over it keep
 * their size on every phone (Android's web view honours this; WebKit's pinch is held by the studio).
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

/**
 * Route entry for /designs/<id> — routing only: one design's own page;
 * `?from=proposals` when the Proposals page opened it, so its way back returns there; `?step=result`
 * from a notice of its signs, which opens it there.
 */
export default async function DesignPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; step?: string }>;
}) {
  const { id } = await params;
  const { from, step } = await searchParams;
  // A second design keeps this page mounted with new params: keyed by the id, it starts afresh.
  return (
    <DesignScreen
      key={id}
      designId={id}
      fromProposals={from === SITE_DETAILS_FROM_PROPOSALS}
      asked={step ?? null}
    />
  );
}
