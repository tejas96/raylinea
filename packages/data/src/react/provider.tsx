'use client';
import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useLayoutEffect, useState } from 'react';
import type { DataLayer } from '../data-layer';
import { DataLayerContext, WindowSeatContext } from './context';
import { createQueryClient } from './query-client';
import { createWindowSeat } from './window-seat';

export function DataProvider({ layer, children }: { layer: DataLayer; children: ReactNode }) {
  // useState initialiser, not a module constant: one client per mounted tree, created once.
  const [queryClient] = useState(createQueryClient);
  const [windowSeat] = useState(() => createWindowSeat(queryClient));
  // Before the first read leaves: those go out in effects, which all come after this one.
  useLayoutEffect(() => layer.showsSeat(windowSeat.seat), [layer, windowSeat]);
  useEffect(() => windowSeat.listen(), [windowSeat]);
  return (
    <QueryClientProvider client={queryClient}>
      <DataLayerContext.Provider value={layer}>
        <WindowSeatContext.Provider value={windowSeat}>{children}</WindowSeatContext.Provider>
      </DataLayerContext.Provider>
    </QueryClientProvider>
  );
}
