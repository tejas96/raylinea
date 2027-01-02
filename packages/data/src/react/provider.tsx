'use client';
import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useLayoutEffect, useState } from 'react';
import type { DataLayer } from '../data-layer';
import { DataLayerContext, WindowSeatContext } from './context';
import { forgetFirstAnswers, takeFirstAnswers } from './first-page';
import { createQueryClient } from './query-client';
import { createWindowSeat } from './window-seat';

export function DataProvider({ layer, children }: { layer: DataLayer; children: ReactNode }) {
  // useState initialiser, not a module constant: one client per mounted tree, created once.
  const [queryClient] = useState(() => {
    const client = createQueryClient();
    takeFirstAnswers(client);
    return client;
  });
  const [windowSeat] = useState(() => {
    const made = createWindowSeat(queryClient);
    // A server reads while it draws, and runs no effect.
    if (layer.isForFirstPage) layer.showsSeat(made.seat);
    return made;
  });
  // Before the first read leaves: those go out in effects, which all come after this one.
  useLayoutEffect(() => layer.showsSeat(windowSeat.seat), [layer, windowSeat]);
  useEffect(() => windowSeat.listen(), [windowSeat]);
  useEffect(forgetFirstAnswers, []);
  return (
    <QueryClientProvider client={queryClient}>
      <DataLayerContext.Provider value={layer}>
        <WindowSeatContext.Provider value={windowSeat}>{children}</WindowSeatContext.Provider>
      </DataLayerContext.Provider>
    </QueryClientProvider>
  );
}
