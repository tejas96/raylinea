import type { ChannelsPack } from '../../channels/pack';

/** No law names hours. These are the ones a company starts with. */
const WORKDAY = { from: '09:00', to: '20:00' };

export const DE_CHANNELS: ChannelsPack = {
  usual: ['mail', 'call', 'letter', 'whatsapp'],
  adverts: [
    { channel: 'call', needs: 'yes', enquiryDays: null, isOpenToCustomers: false },
    { channel: 'sms', needs: 'yes', enquiryDays: null, isOpenToCustomers: false },
    { channel: 'whatsapp', needs: 'yes', enquiryDays: null, isOpenToCustomers: false },
    { channel: 'mail', needs: 'yes', enquiryDays: null, isOpenToCustomers: true },
    { channel: 'letter', needs: 'nothing', enquiryDays: null, isOpenToCustomers: true },
  ],
  advertHours: { workdays: WORKDAY, saturday: null, sunday: null },
  advertHoursByRegion: {},
  serviceHours: {
    workdays: { from: '08:00', to: '20:00' },
    saturday: { from: '09:00', to: '18:00' },
    sunday: null,
  },
  askAgainAfterDays: null,
  yesFadesAfterMonths: 24,
  proofMonths: 60,
  stopWithinDays: 0,
  stopWords: ['stop', 'stopp', 'abmelden'],
  recordingNeeds: 'allSides',
  recordingNeedsByRegion: {},
  leadSources: [
    { id: 'website', name: { en: 'Website' } },
    { id: 'call', name: { en: 'Phone call' } },
    { id: 'referral', name: { en: 'Referral' } },
    { id: 'fair', name: { en: 'Trade fair' } },
    { id: 'leadPortal', name: { en: 'Lead portal' } },
    { id: 'energyAdviser', name: { en: 'Energy adviser' } },
    { id: 'housingFirm', name: { en: 'Housing company' } },
  ],
};
