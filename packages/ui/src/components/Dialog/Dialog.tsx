import { lateOver } from '../../primitives/late';

export const Dialog = lateOver(() => import('./DialogOver').then((file) => file.DialogOver));
