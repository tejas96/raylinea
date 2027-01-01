import type { ReactNode } from 'react';
import { LookOnly } from '../../../../features/frame';

/** The company's own choices for its papers — routing only. */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return <LookOnly focus>{children}</LookOnly>;
}
