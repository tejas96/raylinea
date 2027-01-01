import { DesignScreen } from '@raylinea/studio/studio';
import type { Viewport } from 'next';

/** The studio is a map: a pinch zooms the map, never the page, so its bars keep their size. */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

/** Route entry for /designs/<id> — routing only. `?step=result` opens it on its *Result*. */
export default async function DesignPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const [{ id }, { step }] = await Promise.all([params, searchParams]);
  // A second design keeps this page mounted with new params: keyed by the id, it starts afresh.
  return <DesignScreen key={id} designId={id} fromProposals asked={step ?? null} />;
}
