import type { Messages } from '../../../i18n/validate';

type Names = Messages['Studio']['names'];
export type StudioStep = keyof Names;

/** The steps of the 3D studio. The messages name them in the order of the work. */
export function studioSteps(names: Names) {
  return Object.keys(names) as StudioStep[];
}
