import type { TranslatedText } from '@raylinea/contracts';
import type { Right } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import type { ShellGlyphName } from '@raylinea/ui';

/** A page of the settings, as its own short menu and the search name it. */
export interface SettingsPlace {
  /** Its name in the address: `/settings/company`. */
  readonly key: string;
  readonly group: 'company' | 'sales' | 'people' | 'safety';
  readonly glyph: ShellGlyphName;
  readonly label: (t: Translate) => TranslatedText;
  /** What else people call it, or look for on it, with a comma between them. */
  readonly finds: (t: Translate) => string;
  /** Any one of them opens it; without one everybody does. */
  readonly rights?: readonly Right[];
}

/**
 * **Every page of the settings**, in the order of its short menu. A later part of the product adds its line
 * here, and it is in the menu, in the search and behind its right at once. What it draws is `settingsParts`.
 */
export const settingsPlaces = [
  {
    key: 'company',
    group: 'company',
    glyph: 'building',
    label: (t) => t('settings.company'),
    finds: (t) => t('find.company'),
    rights: ['company.edit', 'company.numbers'],
  },
  {
    key: 'look',
    group: 'company',
    glyph: 'palette',
    label: (t) => t('settings.look'),
    finds: (t) => t('find.look'),
    rights: ['company.edit'],
  },
  {
    key: 'numbers',
    group: 'company',
    glyph: 'sliders',
    label: (t) => t('settings.numbers'),
    finds: (t) => t('find.numbers'),
    rights: ['company.numbers'],
  },
  {
    key: 'paid',
    group: 'company',
    glyph: 'wallet',
    label: (t) => t('settings.paid'),
    finds: (t) => t('find.paid'),
    rights: ['books.see'],
  },
  {
    key: 'leads',
    group: 'sales',
    glyph: 'board',
    label: (t) => t('settings.leads'),
    finds: (t) => t('find.leadSetUp'),
    rights: ['lead.editBoards'],
  },
  {
    key: 'rules',
    group: 'sales',
    glyph: 'sort',
    label: (t) => t('settings.rules'),
    finds: (t) => t('find.leadRules'),
    rights: ['lead.editBoards'],
  },
  {
    key: 'areas',
    group: 'sales',
    glyph: 'map',
    label: (t) => t('settings.areas'),
    finds: (t) => t('find.areas'),
    rights: ['lead.editBoards'],
  },
  {
    key: 'team',
    group: 'people',
    glyph: 'people',
    label: (t) => t('menu.team'),
    finds: (t) => t('find.team'),
  },
  {
    key: 'roles',
    group: 'people',
    glyph: 'shield',
    label: (t) => t('settings.roles'),
    finds: (t) => t('find.roles'),
    rights: ['role.manage'],
  },
  {
    key: 'log',
    group: 'safety',
    glyph: 'clock',
    label: (t) => t('settings.log'),
    finds: (t) => t('find.log'),
    rights: ['log.see'],
  },
  {
    key: 'privacy',
    group: 'safety',
    glyph: 'lock',
    label: (t) => t('settings.privacy'),
    finds: (t) => t('find.privacy'),
    rights: ['lead.editBoards', 'lead.delete'],
  },
  {
    key: 'data',
    group: 'safety',
    glyph: 'download',
    label: (t) => t('settings.data'),
    finds: (t) => t('find.data'),
    rights: ['company.edit'],
  },
] as const satisfies readonly SettingsPlace[];
