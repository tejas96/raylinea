import type { WiringFault } from '@raylinea/domain';

/** What is wrong with one inverter. */
type OfBox = Extract<WiringFault, { readonly box: number }>['kind'];

/**
 * The same thing wrong with three inverters or more (`T-M05-006`): one line that counts them, and what follows
 * from it; `null`: what is said of one of them holds for all.
 */
export const BOXES: Readonly<Record<OfBox, readonly [{ id: string }, { id: string } | null]>> = {
  gone: [
    /*i18n*/ { id: 'The wall or the roof of {count, number} inverters is gone' },
    /*i18n*/ { id: 'They need a new place' },
  ],
  blocked: [
    /*i18n*/ { id: '{count, number} inverters cannot stand where they are' },
    /*i18n*/ { id: 'Move them to a free place' },
  ],
  indoors: [
    /*i18n*/ { id: '{count, number} inverters are made for inside' },
    /*i18n*/ { id: 'Rain breaks them. Move them inside' },
  ],
  in_sun: [
    /*i18n*/ { id: '{count, number} inverters stand in the sun' },
    /*i18n*/ { id: 'Heat makes their life shorter' },
  ],
  way_out: [/*i18n*/ { id: '{count, number} inverters stand near the door' }, null],
  walk: [
    /*i18n*/ { id: 'Little room to walk past {count, number} inverters' },
    /*i18n*/ { id: 'A person must reach them to repair them' },
  ],
  over_panels: [
    /*i18n*/ { id: '{count, number} inverters have too many panels' },
    /*i18n*/ { id: 'Share evenly, or use more inverters' },
  ],
  empty: [
    /*i18n*/ { id: '{count, number} inverters have no string' },
    /*i18n*/ { id: 'Share evenly, or take them away' },
  ],
  full: [
    /*i18n*/ { id: 'A lot of panels for {count, number} inverters' },
    /*i18n*/ { id: 'They work, but they hold power back at noon' },
  ],
  big: [
    /*i18n*/ { id: '{count, number} inverters are a bit big' },
    /*i18n*/ { id: 'They work, but they cost more' },
  ],
  too_big: [
    /*i18n*/ { id: '{count, number} inverters are too big for their panels' },
    /*i18n*/ { id: 'They work, but they cost more' },
  ],
  three_phase: [/*i18n*/ { id: '{count, number} inverters need a 3-phase meter' }, null],
  one_phase: [/*i18n*/ { id: '{count, number} inverters give 1 phase' }, null],
  other_volts: [
    /*i18n*/ { id: '{count, number} inverters do not give the volts of the street' },
    /*i18n*/ { id: 'They need a transformer' },
  ],
  guessed: [
    /*i18n*/ { id: 'One number of {count, number} inverters is missing' },
    /*i18n*/ { id: 'Most current for a short circuit. The datasheet says it' },
  ],
};

/** What every inverter has in the same way. */
export const ALL: Partial<Record<WiringFault['kind'], { id: string }>> = {
  full: /*i18n*/ { id: 'A lot of panels for these inverters' },
  big: /*i18n*/ { id: 'These inverters are a bit big' },
  too_big: /*i18n*/ { id: 'These inverters are too big for this roof' },
  three_phase: /*i18n*/ { id: 'These inverters need a 3-phase meter' },
  one_phase: /*i18n*/ { id: 'These inverters give 1 phase' },
  other_volts: /*i18n*/ { id: 'These inverters do not give the volts of the street' },
};

/** What follows from it, said of them all. */
export const ALL_WHY: Partial<Record<WiringFault['kind'], { id: string }>> = {
  full: /*i18n*/ { id: 'They work, but they hold power back at noon' },
  big: /*i18n*/ { id: 'They work, but they cost more' },
  too_big: /*i18n*/ { id: 'They work, but they cost more' },
};
