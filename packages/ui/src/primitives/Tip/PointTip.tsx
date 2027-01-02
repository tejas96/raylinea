import { lateOver } from '../late';

/** One tip for many places: the caller says where it stands and when. */
export const PointTip = lateOver(() => import('./PointTipOver').then((file) => file.PointTipOver));
