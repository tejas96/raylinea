import type { Metadata } from 'next';
import type { ComponentType } from 'react';

/** A page being printed is for the document renderer alone: no search engine, and no address told on. */
export const paperPageMetadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

interface PaperPageProps {
  params: Promise<{ paperId: string }>;
  searchParams: Promise<{ grant?: string | string[] }>;
}

/**
 * The route of one paper, `/print/<kind>/<paperId>?grant=…`, in each app that prints. The document
 * renderer alone opens it; the grant in the query is its whole authority, and the api refuses a page
 * without one that holds.
 */
export function paperPage(Screen: ComponentType<{ paperId: string; grant: string }>) {
  return async function PaperPage({ params, searchParams }: PaperPageProps) {
    const [{ paperId }, { grant }] = await Promise.all([params, searchParams]);
    return <Screen paperId={paperId} grant={typeof grant === 'string' ? grant : ''} />;
  };
}
