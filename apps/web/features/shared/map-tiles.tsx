'use client';
import { createContext, type ReactNode, useContext } from 'react';

const TilesContext = createContext<string | null>(null);

/** Where the pictures of the map come from; `null` where the installation shows no map. */
export const useMapTiles = () => useContext(TilesContext);

/** The server reads the address from its environment, and every map under this has it. */
export function MapTiles({
  from,
  children,
}: {
  readonly from: string;
  readonly children: ReactNode;
}) {
  return <TilesContext value={from === 'off' ? null : from}>{children}</TilesContext>;
}
