import { useWindowStep } from '../../primitives/use-window-step';

/**
 * Whether the window has room for the side menu. `null` until the browser answers: a part that branches
 * on it draws nothing rather than the wrong arrangement for a frame.
 */
export function useDesktopShell(): boolean | null {
  return useWindowStep('--bp-desktop');
}
