import { useMedia } from '../../primitives/use-media';

/** Whether a `SidePanel` stands beside the page now, or is a sheet over it. */
export function useSidePanelWide(): boolean {
  return useMedia('(min-width: 720px)');
}
