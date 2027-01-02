import type { TranslatedText } from '@raylinea/contracts';
import type { Translate } from '@raylinea/i18n';

/** The parts of the own profile, in the order a person needs them. `/me` itself is their list on a phone. */
const PARTS = {
  you: { href: '/me/you', label: (t: Translate<'me'>): TranslatedText => t('me.you') },
  'sign-in': { href: '/me/sign-in', label: (t: Translate<'me'>) => t('me.login') },
  look: { href: '/me/look', label: (t: Translate<'me'>) => t('me.look') },
  notices: { href: '/me/notices', label: (t: Translate<'me'>) => t('me.notices') },
  devices: { href: '/me/devices', label: (t: Translate<'me'>) => t('me.devices') },
} as const;
export type MePart = keyof typeof PARTS;

export function isMePart(name: string): name is MePart {
  return Object.hasOwn(PARTS, name);
}

export const partsIn = (t: Translate<'me'>) =>
  Object.entries(PARTS).map(([key, { href, label }]) => ({ key, href, label: label(t) }));
