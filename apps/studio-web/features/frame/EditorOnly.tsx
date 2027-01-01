'use client';
import { useLookOnly } from '@raylinea/data/react';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';

/** A page that only changes things. Who may not change them is taken to `readAt`, where the same can be read. */
export function EditorOnly({ readAt, children }: { readAt: string; children: ReactNode }) {
  const router = useRouter();
  const looks = useLookOnly() !== null;
  useEffect(() => {
    if (looks) router.replace(readAt);
  }, [looks, readAt, router]);
  return looks ? null : children;
}
