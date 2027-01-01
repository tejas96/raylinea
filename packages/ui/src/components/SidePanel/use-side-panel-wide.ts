import { useWindowStep } from '../../primitives/use-window-step';

/** Whether a `SidePanel` stands beside the page now, or is a sheet over it. */
export function useSidePanelWide(): boolean {
  return useWindowStep('--bp-tablet') ?? false;
}
