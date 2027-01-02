'use client';
import { type FrameSetup, frameSetupSchema } from '@raylinea/contracts';
import { hearProduct } from './product-line';

/** How the page stands in the product: what the product told last. */
type ProductSetup = Pick<FrameSetup, 'seen' | 'exits'>;

/** With no product around the page, or an old one that never tells. */
const UNTOLD: ProductSetup = { seen: null, exits: false };

let setup = UNTOLD;
let hearing = false;
const followers = new Set<() => void>();

/** Light and dark are one mark on the page, which every colour follows; with none the device says it (`base.css`). */
function wear(theme: FrameSetup['theme']): void {
  const page = document.documentElement;
  if (theme === null) delete page.dataset.theme;
  else page.dataset.theme = theme;
}

/** The colours a page opens with are there at once: the fade is for a person who changes them. */
const endFades = () => {
  for (const fade of document.getAnimations()) {
    if (fade instanceof CSSTransition) fade.finish();
  }
};

/** Listens for as long as the page lives. Started before the page says its first word, so none is missed. */
export function hearProductSetup(): void {
  if (hearing) return;
  hearing = true;
  hearProduct(frameSetupSchema, ({ theme, seen, exits }) => {
    wear(theme);
    if (setup === UNTOLD) endFades();
    setup = { seen, exits };
    for (const follow of followers) follow();
  });
}

export const productSetup = (): ProductSetup => setup;

/** The product told how the page stands in it, and the page wears its colours. */
export const productTold = (): boolean => setup !== UNTOLD;

/** Runs `onChange` each time the product tells. Returns the way to stop. */
export function followProductSetup(onChange: () => void): () => void {
  followers.add(onChange);
  return () => followers.delete(onChange);
}
