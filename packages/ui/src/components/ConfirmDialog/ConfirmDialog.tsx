import { lateOver } from '../../primitives/late';

export const ConfirmDialog = lateOver(() =>
  import('./ConfirmOver').then((file) => file.ConfirmOver),
);
