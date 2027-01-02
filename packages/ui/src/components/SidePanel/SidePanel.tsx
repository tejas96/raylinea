import { lateOver } from '../../primitives/late';

export const SidePanel = lateOver(() => import('./PanelOver').then((file) => file.PanelOver));
