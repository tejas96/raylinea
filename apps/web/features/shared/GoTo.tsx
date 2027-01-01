'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Takes the person to another page in place of this one: Back does not come here again. */
export function GoTo({ href }: { href: string }) {
  const { replace } = useRouter();
  useEffect(() => replace(href), [replace, href]);
  return null;
}
