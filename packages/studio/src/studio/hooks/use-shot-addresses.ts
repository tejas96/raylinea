'use client';
import type { ViewsShown } from '@raylinea/data/react';
import { useEffect, useState } from 'react';

type Addresses = Readonly<Record<string, string>>;

const NONE: Addresses = {};

/** An address of each picture that this device holds, by its name: the browser keeps a picture until it is let go. */
export function useShotAddresses(shots: ViewsShown['shots']): Addresses {
  const [addresses, setAddresses] = useState(NONE);
  useEffect(() => {
    const made = Object.fromEntries(
      [...shots].map(([name, bytes]) => [
        name,
        URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })),
      ]),
    );
    setAddresses(made);
    return () => {
      for (const address of Object.values(made)) URL.revokeObjectURL(address);
    };
  }, [shots]);
  return addresses;
}
