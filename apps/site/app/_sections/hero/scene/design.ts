import type { Form } from './files';

/** One panel of 585 W, the same in both designs. */
export const panelKw = 0.585;

/** How much of the height the picture fills. The rest is sky behind the title. */
export function pictureShare(form: Form) {
  return form === 'tall' ? 0.72 : 0.8;
}
