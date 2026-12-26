/** What is wrong with the site as a whole, and with a house that no line comes to. */
export const SITE = {
  onePhase: /*i18n*/ { id: 'Too big for a 1-phase meter' },
  onePhaseWhy: /*i18n*/ { id: 'It takes less than {most}. You have {kw}' },
  free: /*i18n*/ {
    id: '{count, plural, one {# panel is on no string} other {# panels are on no string}}',
  },
  freeWhy: /*i18n*/ { id: '{count, plural, one {It makes no power} other {They make no power}}' },
  cold: /*i18n*/ { id: 'We guess {temperature} for the coldest dawn' },
  coldFar: /*i18n*/ { id: 'The nearest weather station is {km} away' },
  coldNone: /*i18n*/ { id: 'No weather station is near' },
  load: /*i18n*/ { id: 'The bill allows {load}. You have {kw}' },
  loadWhy: /*i18n*/ { id: 'Ask for more, or use fewer panels' },
  noBattery: /*i18n*/ { id: 'Nothing gives power at night' },
  noBatteryWhy: /*i18n*/ { id: 'Add a battery, or say that there is a meter' },
  smallBattery: /*i18n*/ { id: 'The battery is too small for this much sun' },
  smallBatteryWhy: /*i18n*/ {
    id: '{panels} of panels, {battery} of battery. What is not used or stored is lost',
  },
  shutOff: /*i18n*/ { id: 'Each panel needs a shut-off part here' },
  shutOffWhy: /*i18n*/ { id: 'It goes under the panel, on the roof' },
  transformer: /*i18n*/ { id: 'Above {kw} the line is high voltage' },
  transformerWhy: /*i18n*/ {
    id: 'A transformer stands between your boards and the line. An engineer draws it',
  },
} as const;
