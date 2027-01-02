import { type ReactNode, Suspense } from 'react';
import { DoorLayout } from '../../features/door';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <DoorLayout>
      <Suspense>{children}</Suspense>
    </DoorLayout>
  );
}
