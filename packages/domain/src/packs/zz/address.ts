import type { AddressPack } from '../../address/pack';

const LINE = {
  example: '',
  isRequired: false,
  isAsked: true,
  kind: 'text',
  isDigits: false,
  pattern: null,
  format: null,
} as const;

/** Free lines, printed as they were typed: no order of town and post code is right for every country. */
export const ZZ_ADDRESS: AddressPack = {
  parts: [
    { ...LINE, name: 'line1', label: { en: 'Address, line 1' }, isRequired: true },
    { ...LINE, name: 'line2', label: { en: 'Address, line 2' } },
    { ...LINE, name: 'line3', label: { en: 'Address, line 3' } },
    { ...LINE, name: 'line4', label: { en: 'Address, line 4' } },
  ],
  printed: ['{line1}', '{line2}', '{line3}', '{line4}'],
  regions: [],
  hasRegionWords: false,
  languageByRegion: {},
};
