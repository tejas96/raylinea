import type { BatteryFault } from '@raylinea/domain';

/**
 * What is wrong with a battery (`T-M05-006`), in two lines: what it is, and what puts it right. `{nth}` is the
 * inverter it hangs on, 0 where it needs no number.
 */
export const BATTERY_FAULT: Readonly<
  Record<BatteryFault, readonly [{ id: string }, { id: string }]>
> = {
  gone: [
    /*i18n*/ {
      id: '{nth, plural, =0 {The place of the battery is gone} other {The place of the battery of inverter # is gone}}',
    },
    /*i18n*/ { id: 'It needs a new place' },
  ],
  blocked: [
    /*i18n*/ {
      id: '{nth, plural, =0 {The battery cannot stand there} other {The battery of inverter # cannot stand there}}',
    },
    /*i18n*/ { id: 'Move it to a free place' },
  ],
  no_fit: [
    /*i18n*/ {
      id: '{nth, plural, =0 {The battery does not work with this inverter} other {The battery does not work with inverter #}}',
    },
    /*i18n*/ { id: 'Take another battery, or a hybrid inverter' },
  ],
  indoors: [
    /*i18n*/ {
      id: '{nth, plural, =0 {The battery is made for inside} other {The battery of inverter # is made for inside}}',
    },
    /*i18n*/ { id: 'Rain breaks it. Move it inside' },
  ],
  in_sun: [
    /*i18n*/ {
      id: '{nth, plural, =0 {The battery stands in the sun} other {The battery of inverter # stands in the sun}}',
    },
    /*i18n*/ { id: 'Heat makes its life shorter' },
  ],
};
