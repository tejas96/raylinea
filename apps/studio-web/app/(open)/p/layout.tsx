import type { Metadata } from 'next';
import type { ReactNode } from 'react';

/**
 * A customer's page is the solar company's, so its tab never wears Raylinea's icon — an empty one
 * takes its place — and a link preview never carries Raylinea's own line. Set here, above the page,
 * because a dead link's not-found keeps only what a layout says.
 */
export const metadata: Metadata = { icons: { icon: 'data:,' }, description: null };

export default function CustomerLinkLayout({ children }: { children: ReactNode }) {
  return children;
}
