'use client';
import { createContext, useContext } from 'react';
import type { DataLayer, Repositories } from '../data-layer';
import type { WindowSeat } from './window-seat';

export const DataLayerContext = createContext<DataLayer | null>(null);

export function useDataLayer(): DataLayer {
  const layer = useContext(DataLayerContext);
  if (!layer) throw new Error('useDataLayer must be used inside <DataProvider>');
  return layer;
}

export const WindowSeatContext = createContext<WindowSeat | null>(null);

export function useWindowSeat(): WindowSeat {
  const seat = useContext(WindowSeatContext);
  if (!seat) throw new Error('useWindowSeat must be used inside <DataProvider>');
  return seat;
}

export function useRepositories(): Repositories {
  return useDataLayer().repositories;
}
