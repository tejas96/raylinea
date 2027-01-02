import { useState, useSyncExternalStore } from 'react';
import { lateOver } from '../../primitives/late';
import type { ToastHostProps } from './Toast.types';
import { createToastBus, type ToastBus, ToastContext } from './toast-bus';

const Corner = lateOver<{ open: boolean; bus: ToastBus }>(() =>
  import('./ToastCorner').then((file) => file.ToastCorner),
);

/** Holds the app, and the corner its messages come up in. */
export function ToastHost({ children }: ToastHostProps) {
  const [bus] = useState(createToastBus);
  const isWaiting = useSyncExternalStore(bus.subscribe, bus.isWaiting, () => false);
  return (
    <ToastContext value={bus}>
      {children}
      <Corner open={isWaiting} bus={bus} />
    </ToastContext>
  );
}
