import type { Coordinate } from '../format/areas';
import { westernDigits } from '../format/digits';
import { readFigure } from '../format/number';
import type { UtilityDirectory } from '../format/utility';
import { pinTexts, readCoordinatePair, readCoordinates, roundPin } from './coordinates';
import type { StudioSite } from './site';
import type { SiteForm, SiteFormEvent } from './site-form-facts';
import {
  noPlace,
  withAreaPicked,
  withDistrictPicked,
  withPinDistrict,
  withPlace,
  withPointLocated,
} from './site-form-region';
import { type DesignMount, SITE_NAME_MAX } from './vocabulary';

/**
 * Site details as a person fills them: one form, decided here once for the web and
 * the phone. The reducer owns every decision — what a found place fills, what a moved pin keeps,
 * what a changed state does to the operator; the hook that runs it owns the searches and the save.
 */

export * from './site-form-facts';
export { districtFromPlace } from './site-form-region';

const NO_FIGURE = /[^0-9.,\s-]/g;
/** The most a site's sanctioned load holds, in kW. */
export const SITE_LOAD_MAX_KW = 100_000;
/** The smallest load: it is kept with two decimals, so a smaller one would be kept as none. */
export const SITE_LOAD_MIN_KW = 0.01;

/** A load as it is typed: what a figure is written with, and nothing else; it is read at the save. */
export const siteLoadTyped = (typed: string): string => westernDigits(typed).replace(NO_FIGURE, '');

/** The form a design opens with: the site as its host holds it, the name given once when it has none. */
export function siteFormOf(
  site: StudioSite,
  mount: DesignMount,
  nameWhenNone: string | null,
): SiteForm {
  const { pin } = site;
  const district = site.area?.district ?? null;
  return {
    name: (site.name ?? nameWhenNone ?? '').slice(0, SITE_NAME_MAX),
    mount,
    mode: site.address === null && pin !== null ? 'coordinates' : 'address',
    address: site.address ?? '',
    ...(pin === null ? { latitude: '', longitude: '' } : pinTexts(pin)),
    placed: pin,
    pin,
    fault: null,
    area: site.area,
    areaFromPlace: false,
    districtSaid: district === null ? null : { district, at: pin, fromPlace: false },
    utilityOperator: site.utilityOperator,
    supplyPhase: site.supplyPhase,
    sanctionedLoad: site.sanctionedLoadKw === null ? '' : String(site.sanctionedLoadKw),
    loadFaults: 0,
  };
}

/** The two typed numbers read as one answer: a point, a named fault, or nothing yet. */
function withCoordinatesRead(form: SiteForm): SiteForm {
  // The fields already show the standing pin — a map move wrote them, shorter than the pin is
  // kept: reading them back is no new answer, and would pull the pin onto the shorter figure.
  if (form.pin !== null) {
    const shown = pinTexts(form.pin);
    if (form.latitude === shown.latitude && form.longitude === shown.longitude) return form;
  }
  // A pair typed whole into one field ("18.5074, 73.8077") is both halves, as a paste is.
  const pair = readCoordinatePair(form.latitude) ?? readCoordinatePair(form.longitude);
  if (pair !== null) return { ...form, ...pinTexts(pair), placed: pair, pin: pair, fault: null };
  const read = readCoordinates(form.latitude, form.longitude);
  if (read.kind === 'empty') return form;
  if (read.kind === 'fault') return { ...form, ...noPlace, fault: read.fault };
  return { ...form, ...pinTexts(read.point), placed: read.point, pin: read.point, fault: null };
}

/** One step of the form. Total: an event that changes nothing returns the form it was given. */
export function siteFormStep(
  form: SiteForm,
  event: SiteFormEvent,
  directory: UtilityDirectory,
): SiteForm {
  switch (event.kind) {
    case 'name-typed':
      return { ...form, name: event.name.slice(0, SITE_NAME_MAX) };
    case 'mount-picked':
      return { ...form, mount: event.mount };
    case 'mode-picked':
      return { ...form, mode: event.mode, fault: null };
    case 'address-typed':
      // A typed address is a new search: the place the last one found no longer stands.
      return { ...form, address: event.address, ...noPlace, fault: null };
    case 'place-found':
      return withPlace(form, event.place, directory);
    case 'point-located':
      return withPinDistrict(withPointLocated(form, event.place, directory));
    case 'coordinates-typed':
      return {
        ...form,
        latitude: event.latitude ?? form.latitude,
        longitude: event.longitude ?? form.longitude,
        fault: null,
      };
    case 'coordinates-read':
      return withPinDistrict(withCoordinatesRead(form));
    case 'coordinates-pasted': {
      const pin = roundPin(event.point);
      return withPinDistrict({
        ...{ ...form, mode: 'coordinates', ...pinTexts(pin) },
        ...{ placed: pin, pin, fault: null },
      });
    }
    case 'pin-moved': {
      const pin = roundPin(event.point);
      return withPinDistrict({ ...form, ...pinTexts(pin), pin, fault: null });
    }
    case 'pin-reset':
      if (form.placed === null) return form;
      return withPinDistrict({ ...form, ...pinTexts(form.placed), pin: form.placed });
    case 'area-picked':
      return withAreaPicked(form, event.area, directory);
    case 'district-picked':
      return withDistrictPicked(form, event.district);
    case 'operator-picked':
      return { ...form, utilityOperator: event.operator };
    case 'phase-picked':
      return { ...form, supplyPhase: event.phase };
    case 'load-typed':
      return { ...form, sanctionedLoad: siteLoadTyped(event.load), loadFaults: 0 };
    case 'load-read':
      return {
        ...form,
        loadFaults: siteLoadOf(form.sanctionedLoad) === 'fault' ? form.loadFaults + 1 : 0,
      };
  }
}

/** The facts that change together: the person changed the group when any one of them differs. */
const REBASE_GROUPS = [
  ['name'],
  ['mount'],
  // The figures being typed belong to the place: a newer pin never replaces half-typed numbers.
  ['address', 'pin', 'latitude', 'longitude'],
  // A state picks its operator: the pair is the person's, or the newer site's, never half of each.
  ['area', 'utilityOperator'],
  ['supplyPhase'],
  ['sanctionedLoad'],
] as const satisfies readonly (readonly (keyof SiteForm)[])[];

/**
 * What else each group brings with it from the side it is taken from. The place brings its state:
 * a pin the person set stays in the state they saw, though a place in the same state left it as it was.
 */
const REBASE_CARRIES: Partial<Record<keyof SiteForm, readonly (keyof SiteForm)[]>> = {
  address: ['placed', 'fault', 'area', 'utilityOperator', 'areaFromPlace', 'districtSaid'],
  area: ['areaFromPlace', 'districtSaid'],
  sanctionedLoad: ['loadFaults'],
};

const sameValue = (left: unknown, right: unknown): boolean =>
  JSON.stringify(left) === JSON.stringify(right);

/**
 * A newer save of the site met a form still open on the older one: each group of facts the person
 * changed since `opened` stays theirs, and every other group is the newer site's. How the place is
 * given (`mode`) is the person's own and always stays.
 */
export function siteFormRebased(opened: SiteForm, form: SiteForm, newer: SiteForm): SiteForm {
  let rebased: SiteForm = { ...newer, mode: form.mode };
  for (const group of REBASE_GROUPS) {
    const touched = group.some((key) => !sameValue(form[key], opened[key]));
    if (!touched) continue;
    const keys = group.flatMap((key) => [key, ...(REBASE_CARRIES[key] ?? [])]);
    const theirs: Partial<SiteForm> = Object.fromEntries(keys.map((key) => [key, form[key]]));
    rebased = { ...rebased, ...theirs };
  }
  return withPinDistrict(rebased);
}

/** The pin stands apart from the place it was set at: *Put it back* has somewhere to return to. */
export function sitePinMoved(form: SiteForm): boolean {
  const { pin, placed } = form;
  if (pin === null || placed === null) return false;
  return pin.latitude !== placed.latitude || pin.longitude !== placed.longitude;
}

/** The typed load as a figure: none given, one a site can hold, or a text that is no such load. */
export function siteLoadOf(typed: string): number | null | 'fault' {
  if (typed.trim() === '') return null;
  const load = readFigure(typed);
  return load !== null && load >= SITE_LOAD_MIN_KW && load <= SITE_LOAD_MAX_KW ? load : 'fault';
}

const typedOrNone = (text: string): string | null => (text.trim() === '' ? null : text.trim());

/**
 * What the form saves, or `null` while it has no pin — the save a design cannot start without — or
 * holds a load that is none: the load saved before is never wiped by a slip of a key.
 */
export function siteSaveOf(
  form: SiteForm,
): (StudioSite & { readonly pin: Coordinate; readonly mount: DesignMount }) | null {
  const load = siteLoadOf(form.sanctionedLoad);
  if (form.pin === null || load === 'fault') return null;
  return {
    name: typedOrNone(form.name),
    address: typedOrNone(form.address),
    pin: form.pin,
    area: form.area,
    utilityOperator: form.utilityOperator,
    supplyPhase: form.supplyPhase,
    sanctionedLoadKw: load,
    mount: form.mount,
  };
}
