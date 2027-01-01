import type { ReactNode } from 'react';
import { PageFrame } from '../../../features/frame';

/** The pages that are a column of a page — routing only. The product around them has the menu. */
export default function PageLayout({ children }: { children: ReactNode }) {
  return <PageFrame>{children}</PageFrame>;
}
