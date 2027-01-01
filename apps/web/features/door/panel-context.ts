'use client';
import { createContext, useContext, useEffect } from 'react';

export const PanelContext = createContext<(isLaid: boolean) => void>(() => undefined);

/** Whether the house of the door has its panel: it is laid as somebody's company is ready to open. */
export function usePanel(isLaid: boolean): void {
  const lay = useContext(PanelContext);
  useEffect(() => {
    lay(isLaid);
    return () => lay(true);
  }, [lay, isLaid]);
}
